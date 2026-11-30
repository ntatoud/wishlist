import { Placeholder } from "@wishlist/contracts/placeholders/placeholder";
import { Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { AppLayer } from "#/app.ts";
import {
  TEST_APP_URL,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const decodePlaceholder = Schema.decodeUnknownSync(
  Schema.toCodecJson(Placeholder)
);

const decodePlaceholders = Schema.decodeUnknownSync(
  Schema.toCodecJson(Schema.Array(Placeholder))
);

/** The headers of a request, with the Session cookie when there is one. */
const headersWith = (cookie: string | undefined): Headers => {
  const headers = new Headers({ "content-type": "application/json" });

  if (cookie !== undefined) {
    headers.set("cookie", cookie);
  }

  return headers;
};

const post = (body: { readonly label: string }, cookie?: string): Request =>
  new Request(`${TEST_APP_URL}/api/placeholders`, {
    body: JSON.stringify(body),
    headers: headersWith(cookie),
    method: "POST",
  });

const list = (cookie?: string): Request =>
  new Request(`${TEST_APP_URL}/api/placeholders`, {
    headers: headersWith(cookie),
  });

/** The `name=value` pairs of the response's cookies, as a browser sends them back. */
const cookiesOf = (response: Response): string =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

describe("/api/placeholders", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  );

  let session = "";

  beforeAll(async () => {
    const signedUp = await handler(
      new Request(`${TEST_APP_URL}/api/auth/sign-up`, {
        body: JSON.stringify({
          displayName: "Ada",
          email: "ada@example.com",
          password: "correct horse battery",
        }),
        headers: {
          "content-type": "application/json",
          origin: TEST_APP_URL,
          "x-effect-auth-csrf": "1",
        },
        method: "POST",
      })
    );

    session = cookiesOf(signedUp);
  });

  afterAll(dispose);

  it("creates a placeholder, then lists it", async () => {
    const created = await handler(post({ label: "first" }, session));

    expect(created.status).toBe(201);
    const placeholder = decodePlaceholder(await created.json());
    expect(placeholder.label).toBe("first");

    const listed = await handler(list(session));

    expect(listed.status).toBe(200);
    const ids = decodePlaceholders(await listed.json()).map(({ id }) => id);
    expect(ids).toContain(placeholder.id);
  });

  it("refuses an empty label", async () => {
    const response = await handler(post({ label: "" }, session));

    expect(response.status).toBe(400);
  });

  it("refuses to list without a Session", async () => {
    const response = await handler(list());

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toStrictEqual({
      _tag: "SignedOut",
    });
  });

  it("refuses to create without a Session", async () => {
    const response = await handler(post({ label: "nobody's" }));

    expect(response.status).toBe(401);
  });

  it("refuses a Session cookie it did not issue", async () => {
    const response = await handler(list("effect-auth-session=forged"));

    expect(response.status).toBe(401);
  });
});
