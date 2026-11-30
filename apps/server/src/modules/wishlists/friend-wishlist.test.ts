import type { Context } from "effect";
import { Effect, Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { SqlClient } from "effect/sql";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { InviteLink } from "@wishlist/contracts/friends/friend";
import { FriendWishlist } from "@wishlist/contracts/wishlists/friend-wishlist";
import { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { Wishlist } from "@wishlist/contracts/wishlists/wishlist";

import { AppLayer } from "#/app.ts";
import {
  browserHeaders,
  cookiesOf,
  lazyWebHandler,
  signUpRequest,
  TEST_APP_URL,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const decodeFriendWishlist = Schema.decodeUnknownSync(
  Schema.toCodecJson(FriendWishlist)
);

const decodeWishlist = Schema.decodeUnknownSync(Schema.toCodecJson(Wishlist));

const decodeWish = Schema.decodeUnknownSync(Schema.toCodecJson(OwnedWish));

const decodeTagged = Schema.decodeUnknownSync(
  Schema.Struct({ _tag: Schema.String })
);

const decodeId = Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }));

const NO_HANDLE = "nobody_here";

type Body = Readonly<Record<string, string | number | null>>;

const request = (
  method: string,
  path: string,
  cookie: string | undefined,
  body?: Body
): Request => {
  const headers = new Headers(browserHeaders);

  if (cookie !== undefined) {
    headers.set("cookie", cookie);
  }

  const init: RequestInit = { headers, method };

  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }

  return new Request(`${TEST_APP_URL}/api${path}`, init);
};

const wish = (title: string) => ({
  imageUrl: null,
  note: null,
  price: null,
  title,
  url: null,
});

describe("/api/friends/:handle/wishlist", () => {
  // The database's context, to archive a Wish: no endpoint does it yet.
  let database: Context.Context<SqlClient.SqlClient> | undefined;

  const { handler, dispose } = lazyWebHandler(() =>
    HttpRouter.toWebHandler(
      Layer.merge(
        AppLayer,
        Layer.effectDiscard(
          Effect.gen(function* captureDatabase() {
            database = yield* Effect.context<SqlClient.SqlClient>();
          })
        )
      ).pipe(Layer.provide([TestDatabase, TestEnv])),
      { disableLogger: true }
    )
  );

  const archive = async (wishId: string) => {
    if (database === undefined) {
      throw new Error("The database is built on the first request.");
    }

    await Effect.runPromise(
      Effect.gen(function* archiveWish() {
        const sql = yield* SqlClient.SqlClient;

        yield* sql`update wishes set archived_at = now() where id = ${wishId}`;
      }).pipe(Effect.provideContext(database), Effect.orDie)
    );
  };

  const signUp = async (displayName: string) => {
    const handle = displayName.toLowerCase();

    const response = await handler(
      signUpRequest({
        displayName,
        email: `${handle}@example.com`,
        handle,
        password: "correct horse battery",
      })
    );

    const { id } = decodeId(await response.json());

    return { cookie: cookiesOf(response), handle, id };
  };

  const befriend = async (inviter: string, invitee: string) => {
    const link = await handler(request("GET", "/friends/invite-link", inviter));
    const { token } = Schema.decodeUnknownSync(InviteLink)(await link.json());

    const accepted = await handler(
      request("POST", `/invites/${token}/accept`, invitee)
    );

    expect(accepted.status).toBe(200);
  };

  const createWishlist = async (cookie: string, name: string) => {
    const response = await handler(
      request("POST", "/wishlists", cookie, { currency: "JPY", name })
    );

    expect(response.status).toBe(201);

    const { id } = decodeWishlist(await response.json());

    return id;
  };

  const addWish = async (cookie: string, wishlistId: string, body: Body) => {
    const response = await handler(
      request("POST", `/wishlists/${wishlistId}/wishes`, cookie, body)
    );

    expect(response.status).toBe(201);

    const { id } = decodeWish(await response.json());

    return id;
  };

  const read = async (cookie: string | undefined, handle: string) =>
    await handler(request("GET", `/friends/${handle}/wishlist`, cookie));

  const readOk = async (cookie: string, handle: string) => {
    const response = await read(cookie, handle);

    expect(response.status).toBe(200);

    return decodeFriendWishlist(await response.json());
  };

  /** The status and error tag of a read. */
  const answerTo = async (cookie: string, handle: string) => {
    const response = await read(cookie, handle);
    const { _tag: tag } = decodeTagged(await response.json());

    return { status: response.status, tag };
  };

  const statusOf = async (method: string, path: string, cookie: string) => {
    const response = await handler(request(method, path, cookie));

    return response.status;
  };

  let alice = { cookie: "", handle: "", id: "" };
  let bob = { cookie: "", handle: "", id: "" };
  let carol = { cookie: "", handle: "", id: "" };
  let aliceWishlistId = "";

  beforeAll(async () => {
    alice = await signUp("Alice");
    bob = await signUp("Bob");
    carol = await signUp("Carol");
    await befriend(alice.cookie, bob.cookie);
    aliceWishlistId = await createWishlist(alice.cookie, "Birthday");
  });

  afterAll(dispose);

  it("gives a Friend the Owner's name, the Wishlist and its Wishes, newest first, none reserved", async () => {
    const bike = await addWish(alice.cookie, aliceWishlistId, {
      imageUrl: "https://example.com/bike.jpg",
      note: "The blue one",
      price: 25_000,
      title: "A bike",
      url: "https://example.com/bike",
    });

    const book = await addWish(alice.cookie, aliceWishlistId, wish("A book"));

    const seen = await readOk(bob.cookie, alice.handle);

    expect(seen.owner).toStrictEqual({
      displayName: "Alice",
      handle: "alice",
      id: alice.id,
    });
    expect(seen.wishlist).toMatchObject({
      currency: "JPY",
      id: aliceWishlistId,
      name: "Birthday",
    });
    expect(
      seen.wishlist?.wishes.map(({ id, reservation }) => ({ id, reservation }))
    ).toStrictEqual([
      { id: book, reservation: null },
      { id: bike, reservation: null },
    ]);
    expect(seen.wishlist?.wishes[1]).toMatchObject({
      imageUrl: "https://example.com/bike.jpg",
      note: "The blue one",
      price: 25_000,
      title: "A bike",
      url: "https://example.com/bike",
    });
  });

  it("works both ways: the invitee is the inviter's Friend too", async () => {
    const seen = await readOk(alice.cookie, bob.handle);

    expect(seen).toStrictEqual({
      owner: { displayName: "Bob", handle: "bob", id: bob.id },
      wishlist: null,
    });
  });

  it("leaves archived and deleted Wishes out", async () => {
    const archived = await addWish(alice.cookie, aliceWishlistId, wish("Old"));
    const deleted = await addWish(alice.cookie, aliceWishlistId, wish("Gone"));

    await archive(archived);
    await expect(
      statusOf("DELETE", `/wishes/${deleted}`, alice.cookie)
    ).resolves.toBe(204);

    const { wishlist } = await readOk(bob.cookie, alice.handle);
    const ids = wishlist?.wishes.map(({ id }) => id);

    expect(ids).toHaveLength(2);
    expect(ids).not.toContain(archived);
    expect(ids).not.toContain(deleted);
  });

  it("reads a Handle in any letter case", async () => {
    const seen = await readOk(bob.cookie, "ALICE");

    expect(seen.owner.id).toBe(alice.id);
  });

  it("answers the same 404 to a stranger, to the Owner, and for an unknown or malformed Handle", async () => {
    const notFound = { status: 404, tag: "FriendNotFound" };

    await expect(answerTo(carol.cookie, alice.handle)).resolves.toStrictEqual(
      notFound
    );
    await expect(answerTo(alice.cookie, alice.handle)).resolves.toStrictEqual(
      notFound
    );
    await expect(answerTo(bob.cookie, NO_HANDLE)).resolves.toStrictEqual(
      notFound
    );
    await expect(answerTo(bob.cookie, "not a handle!")).resolves.toStrictEqual(
      notFound
    );
  });

  it("answers 401 without a Session", async () => {
    const response = await read(undefined, alice.handle);

    expect(response.status).toBe(401);
  });

  it("answers no Wishlist once the Friend's is deleted", async () => {
    const dave = await signUp("Dave");
    await befriend(dave.cookie, bob.cookie);
    const daveWishlistId = await createWishlist(dave.cookie, "Christmas");
    await addWish(dave.cookie, daveWishlistId, wish("A scarf"));

    await expect(
      statusOf("DELETE", `/wishlists/${daveWishlistId}`, dave.cookie)
    ).resolves.toBe(204);

    const { wishlist } = await readOk(bob.cookie, dave.handle);

    expect(wishlist).toBeNull();
  });
});
