import { Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { UserListItem } from "@wishlist/contracts/users/user-list-item";

import { AppLayer } from "#/app.ts";
import { DEV_USER_PASSWORD, seedDevUsers } from "#/modules/auth/index.ts";
import {
  browserHeaders,
  cookiesOf,
  TEST_APP_URL,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const decodeUsers = Schema.decodeUnknownSync(
  Schema.toCodecJson(Schema.Array(UserListItem))
);

/** A fresh database holding the dev Users, as after `pnpm db:seed`. */
const SeededDatabase = Layer.effectDiscard(seedDevUsers).pipe(
  Layer.provideMerge(TestDatabase)
);

const signIn = (email: string): Request =>
  new Request(`${TEST_APP_URL}/api/auth/signIn`, {
    body: JSON.stringify({ payload: { email, password: DEV_USER_PASSWORD } }),
    headers: browserHeaders,
    method: "POST",
  });

const listUsers = (cookie?: string): Request =>
  new Request(`${TEST_APP_URL}/api/users`, {
    headers: cookie === undefined ? {} : { cookie },
  });

describe("/api/users", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([SeededDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  const signedInAs = async (email: string): Promise<string> =>
    cookiesOf(await handler(signIn(email)));

  it("lists every User to an Admin, with their display name and email", async () => {
    const response = await handler(
      listUsers(await signedInAs("admin@wishlist.dev"))
    );

    expect(response.status).toBe(200);
    const users = decodeUsers(await response.json());
    expect(
      users.map(({ displayName, email }) => ({ displayName, email }))
    ).toStrictEqual([
      { displayName: "User", email: "user@wishlist.dev" },
      { displayName: "Friend", email: "friend@wishlist.dev" },
      { displayName: "Admin", email: "admin@wishlist.dev" },
    ]);
    expect(new Set(users.map(({ id }) => id)).size).toBe(3);
  });

  it("answers 403 Forbidden to a User without a Role", async () => {
    const response = await handler(
      listUsers(await signedInAs("user@wishlist.dev"))
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toStrictEqual({
      _tag: "Forbidden",
    });
  });

  it("answers 401 SignedOut to a visitor", async () => {
    const response = await handler(listUsers());

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toStrictEqual({
      _tag: "SignedOut",
    });
  });
});
