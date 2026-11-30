import { SignedUpUser } from "@wishlist/contracts/auth/sign-up";
import { ConfigProvider, Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { AppLayer } from "#/app.ts";
import {
  TEST_APP_URL,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const decodeUser = Schema.decodeUnknownSync(Schema.toCodecJson(SignedUpUser));

// What the web app sends: its own origin, and the CSRF header of its client.
const browserHeaders = {
  "content-type": "application/json",
  origin: TEST_APP_URL,
  "x-effect-auth-csrf": "1",
};

const PASSWORD = "correct horse battery";

const signUp = (body: {
  readonly email: string;
  readonly displayName: string;
  readonly password: string;
}): Request =>
  new Request(`${TEST_APP_URL}/api/auth/sign-up`, {
    body: JSON.stringify(body),
    headers: browserHeaders,
    method: "POST",
  });

const getSession = (cookie: string): Request =>
  new Request(`${TEST_APP_URL}/api/auth/getSession`, {
    body: JSON.stringify({}),
    headers: { ...browserHeaders, cookie },
    method: "POST",
  });

const signIn = (body: {
  readonly email: string;
  readonly password: string;
}): Request =>
  new Request(`${TEST_APP_URL}/api/auth/signIn`, {
    body: JSON.stringify({ payload: body }),
    headers: browserHeaders,
    method: "POST",
  });

/** The `name=value` pairs of the response's cookies, as a browser sends them back. */
const cookiesOf = (response: Response): string =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

describe("/api/auth/sign-up", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  it("creates the User and signs them in", async () => {
    const response = await handler(
      signUp({
        displayName: "  Ada Lovelace ",
        email: "ada@example.com",
        password: PASSWORD,
      })
    );

    expect(response.status).toBe(201);
    const user = decodeUser(await response.json());
    expect(user.displayName).toBe("Ada Lovelace");

    const session = await handler(getSession(cookiesOf(response)));

    expect(session.status).toBe(200);
    await expect(session.json()).resolves.toMatchObject({
      _tag: "Success",
      value: { claims: { displayName: "Ada Lovelace" }, subjectId: user.id },
    });
  });

  it("sets a Session cookie without Secure on loopback HTTP", async () => {
    const response = await handler(
      signUp({
        displayName: "Lin",
        email: "lin@example.com",
        password: PASSWORD,
      })
    );

    const [cookie] = response.headers.getSetCookie();
    expect(cookie).toContain("HttpOnly");
    expect(cookie).not.toContain("Secure");
  });

  it("stores the email trimmed and lowercased", async () => {
    const response = await handler(
      signUp({
        displayName: "Grace",
        email: "  Grace.Hopper@Example.COM ",
        password: PASSWORD,
      })
    );

    expect(response.status).toBe(201);
    expect(decodeUser(await response.json()).email).toBe(
      "grace.hopper@example.com"
    );
  });

  it("refuses an email already used, whatever its letter case", async () => {
    await handler(
      signUp({
        displayName: "Alan",
        email: "alan@example.com",
        password: PASSWORD,
      })
    );

    const response = await handler(
      signUp({
        displayName: "Not Alan",
        email: "ALAN@example.com",
        password: PASSWORD,
      })
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      _tag: "EmailAlreadyUsed",
    });
    expect(response.headers.getSetCookie()).toStrictEqual([]);
  });

  it("refuses the second of two Sign-ups racing for one email", async () => {
    const responses = await Promise.all([
      handler(
        signUp({
          displayName: "Mae",
          email: "mae@example.com",
          password: PASSWORD,
        })
      ),
      handler(
        signUp({
          displayName: "Not Mae",
          email: "MAE@example.com",
          password: PASSWORD,
        })
      ),
    ]);

    expect(
      responses
        .map(({ status }) => status)
        .toSorted((left, right) => left - right)
    ).toStrictEqual([201, 409]);
  });

  it("refuses a password under 12 characters", async () => {
    const response = await handler(
      signUp({
        displayName: "Short",
        email: "short@example.com",
        password: "elevenchars",
      })
    );

    expect(response.status).toBe(400);
    expect(response.headers.getSetCookie()).toStrictEqual([]);
  });

  it("counts the password in characters, not UTF-16 units", async () => {
    // 6 characters, 12 UTF-16 units.
    const response = await handler(
      signUp({
        displayName: "Emoji",
        email: "emoji@example.com",
        password: "😀".repeat(6),
      })
    );

    expect(response.status).toBe(400);
  });

  it("refuses a password over 1024 characters", async () => {
    const response = await handler(
      signUp({
        displayName: "Long",
        email: "long@example.com",
        password: "a".repeat(1025),
      })
    );

    expect(response.status).toBe(400);
  });

  it("refuses a password with a lone surrogate", async () => {
    const response = await handler(
      signUp({
        displayName: "Lone",
        email: "lone@example.com",
        password: `\uD800${PASSWORD}`,
      })
    );

    expect(response.status).toBe(400);
  });

  it("counts the display name in characters", async () => {
    // 26 characters, 52 UTF-16 units.
    const response = await handler(
      signUp({
        displayName: "😀".repeat(26),
        email: "smiles@example.com",
        password: PASSWORD,
      })
    );

    expect(response.status).toBe(201);
  });

  it.each([
    ["without a dot in its domain", "a@b"],
    ["outside ASCII", "é@x.com"],
    [
      "over 256 characters",
      `${"a".repeat(64)}@${"b".repeat(60)}.${"c".repeat(60)}.${"d".repeat(60)}.${"e".repeat(60)}.com`,
    ],
  ])("refuses an email %s", async (_case, email) => {
    const response = await handler(
      signUp({ displayName: "Odd", email, password: PASSWORD })
    );

    expect(response.status).toBe(400);
  });

  it("refuses an email without an @", async () => {
    const response = await handler(
      signUp({ displayName: "Nope", email: "nope", password: PASSWORD })
    );

    expect(response.status).toBe(400);
  });
});

describe("/api/auth/sign-up on HTTPS", () => {
  const origin = "https://wishlist.example";

  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(
      Layer.provide([
        TestDatabase,
        ConfigProvider.layer(ConfigProvider.fromEnvRecord({ APP_URL: origin })),
      ])
    ),
    { disableLogger: true }
  );

  afterAll(dispose);

  it("sets a Secure Session cookie", async () => {
    const response = await handler(
      new Request(`${origin}/api/auth/sign-up`, {
        body: JSON.stringify({
          displayName: "Kay",
          email: "kay@example.com",
          password: PASSWORD,
        }),
        headers: { ...browserHeaders, origin },
        method: "POST",
      })
    );

    expect(response.status).toBe(201);
    const [cookie] = response.headers.getSetCookie();
    expect(cookie).toContain("Secure");
  });
});

describe("/api/auth/signIn", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  const signedUp = async (email: string): Promise<SignedUpUser> => {
    const response = await handler(
      signUp({ displayName: "Ada", email, password: PASSWORD })
    );

    return decodeUser(await response.json());
  };

  it("signs the User in, with a Session readable afterwards", async () => {
    const user = await signedUp("ada@example.com");

    const response = await handler(
      signIn({ email: "ada@example.com", password: PASSWORD })
    );

    expect(response.status).toBe(200);
    const session = await handler(getSession(cookiesOf(response)));
    await expect(session.json()).resolves.toMatchObject({
      _tag: "Success",
      value: { claims: { displayName: "Ada" }, subjectId: user.id },
    });
  });

  it("finds the User whatever the letter case of the email", async () => {
    await signedUp("grace@example.com");

    const response = await handler(
      signIn({ email: "  Grace@EXAMPLE.com ", password: PASSWORD })
    );

    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie()).not.toStrictEqual([]);
  });

  it.each([
    [
      "a wrong password",
      "alan@example.com",
      "alan@example.com",
      "not the password",
    ],
    ["an unknown email", "mae@example.com", "nobody@example.com", PASSWORD],
  ])(
    "refuses %s with PasswordRejected, without a Session",
    async (_case, registered, email, password) => {
      await signedUp(registered);

      const response = await handler(signIn({ email, password }));

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toStrictEqual({
        _tag: "Failure",
        error: { _tag: "PasswordRejected" },
      });
      expect(response.headers.getSetCookie()).toStrictEqual([]);
    }
  );
});

describe("/api/auth/me", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  const me = (cookie?: string): Request =>
    new Request(`${TEST_APP_URL}/api/auth/me`, {
      headers: cookie === undefined ? {} : { cookie },
    });

  it("answers the User of the Session", async () => {
    const signedUp = await handler(
      signUp({
        displayName: "Ada Lovelace",
        email: "ada@example.com",
        password: PASSWORD,
      })
    );
    const user = decodeUser(await signedUp.json());

    const response = await handler(me(cookiesOf(signedUp)));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toStrictEqual({
      displayName: "Ada Lovelace",
      id: user.id,
    });
  });

  it("answers 401 SignedOut without a Session", async () => {
    const response = await handler(me());

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toStrictEqual({
      _tag: "SignedOut",
    });
  });
});
