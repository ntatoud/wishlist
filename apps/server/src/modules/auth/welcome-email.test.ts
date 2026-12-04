import { Layer } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { AppLayer } from "#/app.ts";
import {
  browserHeaders,
  cookiesOf,
  lazyWebHandler,
  recordedEmails,
  signUpRequest,
  TEST_APP_URL,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const PASSWORD = "correct horse battery";

const appWith = (emails: ReturnType<typeof recordedEmails>) =>
  lazyWebHandler(() =>
    HttpRouter.toWebHandler(
      AppLayer.pipe(Layer.provide([TestDatabase, TestEnv, emails.layer])),
      { disableLogger: true }
    )
  );

/** A Sign-up of `handle`, with `headers` beside the web app's own. */
const signUp = (handle: string, headers: Record<string, string> = {}) => {
  const request = signUpRequest({
    displayName: "Alice Martin",
    email: `${handle}@example.com`,
    handle,
    password: PASSWORD,
  });

  return new Request(request, {
    headers: { ...browserHeaders, ...headers },
  });
};

const getSession = (cookie: string): Request =>
  new Request(`${TEST_APP_URL}/api/auth/getSession`, {
    body: JSON.stringify({}),
    headers: { ...browserHeaders, cookie },
    method: "POST",
  });

describe("the Welcome email at Sign-up", () => {
  const emails = recordedEmails();
  const { handler, dispose } = appWith(emails);

  afterAll(dispose);

  it("goes once to the new User, naming their Handle, in English by default", async () => {
    const response = await handler(signUp("alice"));

    expect(response.status).toBe(201);
    expect(
      emails.sent.map(({ subject, to }) => ({ subject, to }))
    ).toStrictEqual([
      { subject: "Welcome to Zenvie", to: "alice@example.com" },
    ]);
    expect(emails.sent[0]?.text).toMatch(
      /^Hi Alice Martin,[\s\S]*@alice\b[\s\S]*http:\/\/localhost:3000\//u
    );
  });

  it("is in French for a request in French", async () => {
    emails.sent.length = 0;

    await handler(signUp("bruno", { "accept-language": "fr-FR,fr;q=0.9" }));

    expect(emails.sent).toHaveLength(1);
    expect(emails.sent[0]?.subject).toBe("Bienvenue sur Zenvie");
    expect(emails.sent[0]?.text).toContain("@bruno");
  });

  it("follows the language cookie over Accept-Language", async () => {
    emails.sent.length = 0;

    await handler(
      signUp("chloe", { "accept-language": "en-US", cookie: "language=fr" })
    );

    expect(emails.sent[0]?.subject).toBe("Bienvenue sur Zenvie");
  });

  it("is not sent for a refused Sign-up", async () => {
    emails.sent.length = 0;

    const response = await handler(signUp("alice"));

    expect(response.status).toBe(409);
    expect(emails.sent).toHaveLength(0);
  });
});

describe("a Welcome email the transport refuses", () => {
  const { handler, dispose } = appWith(recordedEmails({ failing: true }));

  afterAll(dispose);

  it("leaves the Sign-up standing and the User signed in", async () => {
    const response = await handler(signUp("dora"));

    expect(response.status).toBe(201);

    const session = await handler(getSession(cookiesOf(response)));

    await expect(session.json()).resolves.toMatchObject({ _tag: "Success" });
  });
});
