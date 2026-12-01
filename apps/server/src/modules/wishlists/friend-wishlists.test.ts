import { Effect, Layer, ManagedRuntime, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { SqlClient } from "effect/sql";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { InviteLink } from "@wishlist/contracts/friends/friend";
import {
  FriendWishlist,
  FriendWishlistList,
  OpenedFriendWishlist,
} from "@wishlist/contracts/wishlists/friend-wishlist";
import { MyReservation } from "@wishlist/contracts/wishlists/reservation";
import { OwnedWish } from "@wishlist/contracts/wishlists/wish";

import { AppLayer } from "#/app.ts";
import {
  apiRequest as request,
  cookiesOf,
  lazyWebHandler,
  signUpRequest,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const decodeList = Schema.decodeUnknownSync(
  Schema.toCodecJson(FriendWishlistList)
);

const decodeOpened = Schema.decodeUnknownSync(
  Schema.toCodecJson(OpenedFriendWishlist)
);

const decodeFirst = Schema.decodeUnknownSync(
  Schema.toCodecJson(FriendWishlist)
);

const decodeTagged = Schema.decodeUnknownSync(
  Schema.Struct({ _tag: Schema.String })
);

const decodeId = Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }));

const NO_HANDLE = "nobody_here";

const UNKNOWN_ID = "00000000-0000-7000-8000-000000000000";

const DAY_MS = 86_400_000;

/** Today, shifted by `days`, as `YYYY-MM-DD` in UTC. */
const dayFromToday = (days: number) =>
  new Date(Date.now() + days * DAY_MS)
    .toISOString()
    .slice(0, "YYYY-MM-DD".length);

// One database shared by the app and `insertWishlist`, through one MemoMap.
const memoMap = Layer.makeMemoMapUnsafe();

const database = ManagedRuntime.make(TestDatabase, { memoMap });

const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true, memoMap }
  )
);

/**
 * Inserts a live Wishlist of `ownerId` straight into the database: the API
 * still refuses a User a second live Wishlist (#149 lifts it), and a row lets
 * the test choose `created_at`.
 */
const insertWishlist = async (
  ownerId: string,
  {
    createdAt,
    deleted = false,
    eventDate,
    name,
  }: {
    readonly createdAt: string;
    readonly deleted?: boolean;
    readonly eventDate: string | null;
    readonly name: string;
  }
) =>
  await database.runPromise(
    Effect.gen(function* insert() {
      const sql = yield* SqlClient.SqlClient;
      const deletedAt = deleted ? createdAt : null;

      const rows = yield* sql`
        INSERT INTO wishlists (owner_id, name, currency, event_date, created_at, deleted_at)
        VALUES (${ownerId}, ${name}, 'EUR', ${eventDate}::date, ${createdAt}::timestamptz, ${deletedAt}::timestamptz)
        RETURNING id
      `;

      return decodeId(rows[0]).id;
    })
  );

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

const get = async (cookie: string | undefined, path: string) =>
  await handler(request("GET", path, cookie));

const listOk = async (cookie: string, handle: string) => {
  const response = await get(cookie, `/friends/${handle}/wishlists`);

  expect(response.status).toBe(200);

  return decodeList(await response.json());
};

const openOk = async (cookie: string, handle: string, id: string) => {
  const response = await get(cookie, `/friends/${handle}/wishlists/${id}`);

  expect(response.status).toBe(200);

  return decodeOpened(await response.json());
};

/** The status and error tag of a read. */
const answerTo = async (cookie: string, path: string) => {
  const response = await get(cookie, path);
  const { _tag: tag } = decodeTagged(await response.json());

  return { status: response.status, tag };
};

const NOT_FOUND = { status: 404, tag: "FriendNotFound" };

let alice = { cookie: "", handle: "", id: "" };
let bob = { cookie: "", handle: "", id: "" };
let carol = { cookie: "", handle: "", id: "" };

let wishlists = {
  deleted: "",
  pastLong: "",
  pastRecent: "",
  today: "",
  undatedNew: "",
  undatedOld: "",
  upcoming: "",
};

const setUp = async () => {
  alice = await signUp("Alice");
  bob = await signUp("Bob");
  carol = await signUp("Carol");
  await befriend(alice.cookie, bob.cookie);
  await befriend(carol.cookie, bob.cookie);

  const insert = async (
    name: string,
    eventDate: string | null,
    createdAt: string
  ) => await insertWishlist(alice.id, { createdAt, eventDate, name });

  // Inserted out of order, so an order by insertion would fail.
  wishlists = {
    deleted: await insertWishlist(alice.id, {
      createdAt: "2026-01-07T00:00:00Z",
      deleted: true,
      eventDate: dayFromToday(1),
      name: "Deleted",
    }),
    pastLong: await insert(
      "Long past",
      dayFromToday(-30),
      "2026-01-01T00:00:00Z"
    ),
    pastRecent: await insert(
      "Recent past",
      dayFromToday(-1),
      "2026-01-04T00:00:00Z"
    ),
    today: await insert("Today", dayFromToday(0), "2026-01-06T00:00:00Z"),
    undatedNew: await insert("New undated", null, "2026-01-05T00:00:00Z"),
    undatedOld: await insert("Old undated", null, "2026-01-02T00:00:00Z"),
    upcoming: await insert(
      "Upcoming",
      dayFromToday(20),
      "2026-01-03T00:00:00Z"
    ),
  };
};

describe("/api/friends/:handle/wishlists", () => {
  beforeAll(setUp);

  it("gives a Friend the Owner and their live Wishlists: upcoming soonest first, undated newest first, past most recent first", async () => {
    const { owner, wishlists: listed } = await listOk(bob.cookie, alice.handle);

    expect(owner).toStrictEqual({
      displayName: "Alice",
      handle: "alice",
      id: alice.id,
    });
    expect(listed.map(({ id }) => id)).toStrictEqual([
      wishlists.today,
      wishlists.upcoming,
      wishlists.undatedNew,
      wishlists.undatedOld,
      wishlists.pastRecent,
      wishlists.pastLong,
    ]);
    expect(listed.map(({ isPast }) => isPast)).toStrictEqual([
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
    expect(listed[1]).toStrictEqual({
      currency: "EUR",
      eventDate: dayFromToday(20),
      id: wishlists.upcoming,
      isPast: false,
      name: "Upcoming",
    });
  });

  it("answers an empty list for a Friend with no live Wishlist", async () => {
    const seen = await listOk(alice.cookie, bob.handle);

    expect(seen).toStrictEqual({
      owner: { displayName: "Bob", handle: "bob", id: bob.id },
      wishlists: [],
    });
  });

  it("reads a Handle in any letter case", async () => {
    const seen = await listOk(bob.cookie, "ALICE");

    expect(seen.owner.id).toBe(alice.id);
  });

  it("answers the same 404 to a stranger, to the Owner, and for an unknown Handle", async () => {
    await expect(
      answerTo(carol.cookie, `/friends/${alice.handle}/wishlists`)
    ).resolves.toStrictEqual(NOT_FOUND);
    await expect(
      answerTo(alice.cookie, `/friends/${alice.handle}/wishlists`)
    ).resolves.toStrictEqual(NOT_FOUND);
    await expect(
      answerTo(bob.cookie, `/friends/${NO_HANDLE}/wishlists`)
    ).resolves.toStrictEqual(NOT_FOUND);
  });

  it("answers 401 without a Session", async () => {
    const response = await get(undefined, `/friends/${alice.handle}/wishlists`);

    expect(response.status).toBe(401);
  });
});

describe("/api/friends/:handle/wishlists/:id", () => {
  it("gives a Friend one Wishlist with its Wishes and Reservations", async () => {
    const added = await handler(
      request("POST", `/wishlists/${wishlists.upcoming}/wishes`, alice.cookie, {
        imageUrl: null,
        note: null,
        price: null,
        title: "A kite",
        url: null,
      })
    );

    expect(added.status).toBe(201);

    const { id: wishId } = Schema.decodeUnknownSync(
      Schema.toCodecJson(OwnedWish)
    )(await added.json());

    const reserved = await handler(
      request("POST", `/wishes/${wishId}/reservation`, bob.cookie, {
        comment: "Mine",
      })
    );

    expect(reserved.status).toBe(201);
    Schema.decodeUnknownSync(Schema.toCodecJson(MyReservation))(
      await reserved.json()
    );

    const seen = await openOk(bob.cookie, "Alice", wishlists.upcoming);

    expect(seen.owner).toStrictEqual({
      displayName: "Alice",
      handle: "alice",
      id: alice.id,
    });
    expect(seen.wishlist).toMatchObject({
      currency: "EUR",
      id: wishlists.upcoming,
      name: "Upcoming",
    });
    expect(
      seen.wishlist.wishes.map(({ id, reservation }) => ({ id, reservation }))
    ).toStrictEqual([
      {
        id: wishId,
        reservation: {
          comment: "Mine",
          isMine: true,
          reserver: { displayName: "Bob", id: bob.id },
          updatedSinceReserved: false,
        },
      },
    ]);
  });

  it("answers the same 404 to a stranger, to the Owner, for an unknown Handle, and for a Wishlist deleted, unknown or another Owner's", async () => {
    const carolWishlist = await insertWishlist(carol.id, {
      createdAt: "2026-01-01T00:00:00Z",
      eventDate: null,
      name: "Carol's",
    });

    const paths = [
      [
        carol.cookie,
        `/friends/${alice.handle}/wishlists/${wishlists.upcoming}`,
      ],
      [
        alice.cookie,
        `/friends/${alice.handle}/wishlists/${wishlists.upcoming}`,
      ],
      [bob.cookie, `/friends/${NO_HANDLE}/wishlists/${wishlists.upcoming}`],
      [bob.cookie, `/friends/${alice.handle}/wishlists/${wishlists.deleted}`],
      [bob.cookie, `/friends/${alice.handle}/wishlists/${UNKNOWN_ID}`],
      [bob.cookie, `/friends/${alice.handle}/wishlists/${carolWishlist}`],
    ] as const;

    const answers = await Promise.all(
      paths.map(async ([cookie, path]) => await answerTo(cookie, path))
    );

    expect(answers).toStrictEqual(paths.map(() => NOT_FOUND));
  });
});

describe("/api/friends/:handle/wishlist, several Wishlists", () => {
  afterAll(async () => {
    await dispose();
    await database.dispose();
  });

  it("answers the first Wishlist in the order of the list", async () => {
    const response = await get(bob.cookie, `/friends/${alice.handle}/wishlist`);

    expect(response.status).toBe(200);

    const { wishlist } = decodeFirst(await response.json());

    expect(wishlist?.id).toBe(wishlists.today);
  });
});
