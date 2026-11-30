import { ConfigProvider, Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { SignedUpUser } from "@wishlist/contracts/auth/sign-up";

import { AppLayer } from "#/app.ts";
import { DEV_USER_PASSWORD, seedDevUsers } from "#/modules/auth/index.ts";
import {
  browserHeaders,
  cookiesOf,
  signUpRequest as signUp,
  TEST_APP_URL,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const decodeUser = Schema.decodeUnknownSync(Schema.toCodecJson(SignedUpUser));

const PASSWORD = "correct horse battery";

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

const signOut = (cookie: string): Request =>
  new Request(`${TEST_APP_URL}/api/auth/signOut`, {
    body: JSON.stringify({}),
    headers: { ...browserHeaders, cookie },
    method: "POST",
  });

const placeholders = (cookie: string): Request =>
  new Request(`${TEST_APP_URL}/api/placeholders`, { headers: { cookie } });

const me = (cookie?: string): Request =>
  new Request(`${TEST_APP_URL}/api/auth/me`, {
    headers: cookie === undefined ? {} : { cookie },
  });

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

describe("/api/auth/signOut", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  const signedIn = async (email: string): Promise<string> => {
    const response = await handler(signIn({ email, password: PASSWORD }));

    return cookiesOf(response);
  };

  it("ends the Session, so its cookie is anonymous afterwards", async () => {
    const signedUp = await handler(
      signUp({
        displayName: "Ada",
        email: "ada@example.com",
        password: PASSWORD,
      })
    );

    const session = cookiesOf(signedUp);

    const response = await handler(signOut(session));

    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie().join("; ")).toContain("Max-Age=0");

    const listed = await handler(placeholders(session));

    expect(listed.status).toBe(401);
    await expect(listed.json()).resolves.toStrictEqual({ _tag: "SignedOut" });

    const user = await handler(me(session));

    expect(user.status).toBe(401);
  });

  it("leaves the User's Session on another device active", async () => {
    await handler(
      signUp({
        displayName: "Grace",
        email: "grace@example.com",
        password: PASSWORD,
      })
    );

    const laptop = await signedIn("grace@example.com");
    const phone = await signedIn("grace@example.com");

    await handler(signOut(laptop));

    const onLaptop = await handler(me(laptop));
    const listedOnPhone = await handler(placeholders(phone));
    const onPhone = await handler(me(phone));

    expect(onLaptop.status).toBe(401);
    expect(listedOnPhone.status).toBe(200);
    expect(onPhone.status).toBe(200);
    await expect(onPhone.json()).resolves.toMatchObject({
      displayName: "Grace",
    });
  });
});

const devSignIn = (email: string): Request =>
  new Request(`${TEST_APP_URL}/api/auth/dev-sign-in`, {
    body: JSON.stringify({ email }),
    headers: browserHeaders,
    method: "POST",
  });

/** A fresh database holding the dev Users, as after `pnpm db:seed`. */
const SeededDatabase = Layer.effectDiscard(seedDevUsers).pipe(
  Layer.provideMerge(TestDatabase)
);

describe("pnpm db:seed", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([SeededDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  it.each(["user@wishlist.dev", "friend@wishlist.dev"])(
    "creates %s, who signs in with the dev password",
    async (email) => {
      const response = await handler(
        signIn({ email, password: DEV_USER_PASSWORD })
      );

      expect(response.status).toBe(200);
      expect(response.headers.getSetCookie()).not.toStrictEqual([]);
    }
  );
});

describe("/api/auth/dev-sign-in in development", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(
      Layer.provide([
        SeededDatabase,
        ConfigProvider.layer(
          ConfigProvider.fromEnvRecord({
            APP_URL: TEST_APP_URL,
            NODE_ENV: "development",
          })
        ),
      ])
    ),
    { disableLogger: true }
  );

  afterAll(dispose);

  it("signs in as a seeded User by email", async () => {
    const response = await handler(devSignIn("USER@wishlist.dev"));

    expect(response.status).toBe(204);
    const session = await handler(getSession(cookiesOf(response)));
    await expect(session.json()).resolves.toMatchObject({
      _tag: "Success",
      value: { claims: { displayName: "User" } },
    });
  });

  it("refuses an email no seeded User has", async () => {
    const response = await handler(devSignIn("nobody@wishlist.dev"));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      _tag: "DevSignInUnavailable",
    });
    expect(response.headers.getSetCookie()).toStrictEqual([]);
  });

  it("refuses a User who signed up with another password", async () => {
    await handler(
      signUp({
        displayName: "Real",
        email: "real@example.com",
        password: PASSWORD,
      })
    );

    const response = await handler(devSignIn("real@example.com"));

    expect(response.status).toBe(404);
  });
});

describe("/api/auth/dev-sign-in outside development", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([SeededDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  it("refuses even a seeded User", async () => {
    const response = await handler(devSignIn("user@wishlist.dev"));

    expect(response.status).toBe(404);
    expect(response.headers.getSetCookie()).toStrictEqual([]);
  });
});
