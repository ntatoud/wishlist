import { Layer } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { AppLayer } from "#/app.ts";
import {
  apiRequest as request,
  cookiesOf,
  lazyWebHandler,
  signUpRequest,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  )
);

let users = 0;

/** A new User, signed in: their Session cookie. */
const signedUp = async (displayName = "Ada Lovelace"): Promise<string> => {
  users += 1;

  const response = await handler(
    signUpRequest({
      displayName,
      email: `display-name-${users}@example.com`,
      handle: `display_name_${users}`,
      password: "correct horse battery",
    })
  );

  expect(response.status).toBe(201);

  return cookiesOf(response);
};

const changeDisplayName = async (
  cookie: string | undefined,
  displayName: string
) =>
  await handler(
    request("PUT", "/auth/me/display-name", cookie, { displayName })
  );

describe("/api/auth/me/display-name", () => {
  afterAll(dispose);

  it("changes the display name, trimmed, and answers the User", async () => {
    const cookie = await signedUp();

    const response = await changeDisplayName(cookie, "  Ada King ");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      displayName: "Ada King",
      role: null,
    });

    const me = await handler(request("GET", "/auth/me", cookie));
    await expect(me.json()).resolves.toMatchObject({
      displayName: "Ada King",
    });
  });

  it("changes only the caller's display name", async () => {
    const grace = await signedUp("Grace Hopper");
    const ada = await signedUp("Ada Lovelace");

    await changeDisplayName(ada, "Ada King");

    const me = await handler(request("GET", "/auth/me", grace));
    await expect(me.json()).resolves.toMatchObject({
      displayName: "Grace Hopper",
    });
  });

  it("counts the display name in characters, as Sign-up does", async () => {
    const cookie = await signedUp();

    const response = await changeDisplayName(cookie, "😀".repeat(50));

    expect(response.status).toBe(200);
  });

  describe("refused", () => {
    it.each([
      ["blank", "   "],
      ["over 50 characters", "a".repeat(51)],
    ])(
      "answers 400 to a display name %s, and keeps the old one",
      async (_, displayName) => {
        const cookie = await signedUp();

        const response = await changeDisplayName(cookie, displayName);

        expect(response.status).toBe(400);
        const me = await handler(request("GET", "/auth/me", cookie));
        await expect(me.json()).resolves.toMatchObject({
          displayName: "Ada Lovelace",
        });
      }
    );

    it("answers 401 SignedOut without a Session", async () => {
      const response = await changeDisplayName(undefined, "Ada King");

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toStrictEqual({
        _tag: "SignedOut",
      });
    });
  });
});
