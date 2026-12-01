import { Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { InviteLink } from "@wishlist/contracts/friends/friend";
import { FriendWishlist } from "@wishlist/contracts/wishlists/friend-wishlist";
import { ReservedGroup } from "@wishlist/contracts/wishlists/reserved";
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

const decodeReserved = Schema.decodeUnknownSync(
  Schema.toCodecJson(Schema.Array(ReservedGroup))
);

const decodeFriendWishlist = Schema.decodeUnknownSync(
  Schema.toCodecJson(FriendWishlist)
);

const decodeWishlist = Schema.decodeUnknownSync(Schema.toCodecJson(Wishlist));

const decodeWish = Schema.decodeUnknownSync(Schema.toCodecJson(OwnedWish));

const decodeTagged = Schema.decodeUnknownSync(
  Schema.Struct({ _tag: Schema.String })
);

const decodeId = Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }));

/** A Wish id no Wish has. */
const UNKNOWN_WISH = "0190a4c4-0000-7000-8000-000000000000";

type Body = Readonly<Record<string, string | number | null>>;

interface User {
  readonly cookie: string;
  readonly handle: string;
  readonly id: string;
}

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

/** The status and error tag of an answer. */
const refusal = async (response: Response) => {
  const { _tag: tag } = decodeTagged(await response.json());

  return { status: response.status, tag };
};

const wish = (title: string, fields: Partial<Body> = {}) => ({
  imageUrl: null,
  note: null,
  price: null,
  title,
  url: null,
  ...fields,
});

const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  )
);

const signUp = async (displayName: string): Promise<User> => {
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

const befriend = async (inviter: User, invitee: User) => {
  const link = await handler(
    request("GET", "/friends/invite-link", inviter.cookie)
  );

  const { token } = Schema.decodeUnknownSync(InviteLink)(await link.json());

  const accepted = await handler(
    request("POST", `/invites/${token}/accept`, invitee.cookie)
  );

  expect(accepted.status).toBe(200);
};

const createWishlist = async (owner: User, name: string) => {
  const created = await handler(
    request("POST", "/wishlists", owner.cookie, { currency: "EUR", name })
  );

  expect(created.status).toBe(201);

  return decodeWishlist(await created.json()).id;
};

const addWish = async (
  owner: User,
  wishlistId: string,
  title: string,
  fields: Partial<Body> = {}
) => {
  const response = await handler(
    request(
      "POST",
      `/wishlists/${wishlistId}/wishes`,
      owner.cookie,
      wish(title, fields)
    )
  );

  expect(response.status).toBe(201);

  return decodeWish(await response.json()).id;
};

/** Sends the Owner's write, which must succeed. */
const write = async (
  owner: User,
  method: string,
  path: string,
  body?: Body
) => {
  const response = await handler(request(method, path, owner.cookie, body));

  expect(response.ok).toBeTruthy();
};

const reserve = async (user: User, wishId: string, comment: string | null) => {
  const response = await handler(
    request("POST", `/wishes/${wishId}/reservation`, user.cookie, {
      comment,
    })
  );

  expect(response.status).toBe(201);
};

const reservedOf = async (user: User) => {
  const response = await handler(request("GET", "/reservations", user.cookie));

  expect(response.status).toBe(200);

  return decodeReserved(await response.json());
};

/** The caller's Reservation of `wishId` in Reserved, if any. */
const entry = async (user: User, wishId: string) => {
  const groups = await reservedOf(user);

  return groups
    .flatMap(({ reservations }) => reservations)
    .find((reservation) => reservation.wishId === wishId);
};

const dismiss = async (user: User, wishId: string) =>
  await handler(request("DELETE", `/reservations/${wishId}`, user.cookie));

/** My Reservation of `wishId` as `viewer` sees it on its Owner's Wishlist. */
const seenBy = async (viewer: User, owner: User, wishId: string) => {
  const response = await handler(
    request("GET", `/friends/${owner.handle}/wishlist`, viewer.cookie)
  );

  expect(response.status).toBe(200);

  const { wishlist } = decodeFriendWishlist(await response.json());

  return wishlist?.wishes.find(({ id }) => id === wishId)?.reservation;
};

let alice: User;
let bob: User;
let carol: User;
let wishlistId = "";

const setUp = async () => {
  alice = await signUp("Alice");
  bob = await signUp("Bob");
  carol = await signUp("Carol");
  await befriend(alice, bob);
  await befriend(alice, carol);
  wishlistId = await createWishlist(alice, "Birthday");
};

describe("/api/reservations", () => {
  beforeAll(setUp);

  it("answers an empty list to a User who reserved nothing", async () => {
    const nobody = await signUp("Nobody");

    await expect(reservedOf(nobody)).resolves.toStrictEqual([]);
  });

  it("groups my Reservations by Owner, by name, each with its Wish and comment", async () => {
    const erin = await signUp("Erin");
    const gus = await signUp("Gus");
    const hana = await signUp("Hana");
    await befriend(gus, erin);
    await befriend(hana, erin);

    const gusList = await createWishlist(gus, "Gus's list");
    const hanaList = await createWishlist(hana, "Hana's list");

    const kite = await addWish(hana, hanaList, "A kite", {
      note: "Red",
      price: 1999,
      url: "https://example.com/kite",
    });

    const book = await addWish(gus, gusList, "A book");
    const pen = await addWish(gus, gusList, "A pen");
    await reserve(erin, kite, "With Sam");
    await reserve(erin, book, null);
    await reserve(erin, pen, null);

    const groups = await reservedOf(erin);

    expect(groups.map(({ owner }) => owner)).toStrictEqual([
      { displayName: "Gus", handle: "gus", id: gus.id },
      { displayName: "Hana", handle: "hana", id: hana.id },
    ]);
    // Newest first within a group.
    expect(groups[0]?.reservations.map(({ wishId }) => wishId)).toStrictEqual([
      pen,
      book,
    ]);
    expect(groups[1]?.reservations).toMatchObject([
      {
        comment: "With Sam",
        currency: "EUR",
        note: "Red",
        price: 1999,
        state: { _tag: "Active" },
        title: "A kite",
        updatedSinceReserved: false,
        url: "https://example.com/kite",
        wishId: kite,
        wishlistName: "Hana's list",
      },
    ]);
    expect(
      groups[0]?.reservations.map(({ wishlistName }) => wishlistName)
    ).toStrictEqual(["Gus's list", "Gus's list"]);
  });
});

describe("/api/reservations, whose Reservations show", () => {
  it("shows nobody else's Reservations", async () => {
    const lamp = await addWish(alice, wishlistId, "A lamp");
    await reserve(bob, lamp, "Secret");

    await expect(entry(carol, lamp)).resolves.toBeUndefined();
    await expect(entry(alice, lamp)).resolves.toBeUndefined();
    await expect(entry(bob, lamp)).resolves.toMatchObject({
      comment: "Secret",
    });
  });

  it("flags a Wish whose content the Owner changed after my Reservation, in Reserved and on the Wishlist", async () => {
    const bike = await addWish(alice, wishlistId, "A bike");
    await reserve(bob, bike, null);

    // Writing the same content changes nothing; neither do archive and restore.
    await write(alice, "PUT", `/wishes/${bike}`, wish("A bike"));
    await write(alice, "POST", `/wishes/${bike}/archive`, {
      reason: "Received",
    });
    await write(alice, "DELETE", `/wishes/${bike}/archive`);

    await expect(entry(bob, bike)).resolves.toMatchObject({
      updatedSinceReserved: false,
    });
    await expect(seenBy(bob, alice, bike)).resolves.toMatchObject({
      updatedSinceReserved: false,
    });

    await write(alice, "PUT", `/wishes/${bike}`, wish("A red bike"));

    await expect(entry(bob, bike)).resolves.toMatchObject({
      title: "A red bike",
      updatedSinceReserved: true,
    });
    await expect(seenBy(bob, alice, bike)).resolves.toMatchObject({
      isMine: true,
      updatedSinceReserved: true,
    });
    // Another Friend's view of my Reservation never carries the flag.
    await expect(seenBy(carol, alice, bike)).resolves.toMatchObject({
      isMine: false,
      updatedSinceReserved: false,
    });
  });
});

describe("/api/reservations, an archived Wish", () => {
  it("shows an archived Wish with its reason, and active again once restored", async () => {
    const tent = await addWish(alice, wishlistId, "A tent");
    await reserve(bob, tent, null);
    await write(alice, "POST", `/wishes/${tent}/archive`, {
      reason: "AlreadyHave",
    });

    await expect(entry(bob, tent)).resolves.toMatchObject({
      state: { _tag: "Archived", reason: "AlreadyHave" },
      wishlistName: "Birthday",
    });

    await write(alice, "DELETE", `/wishes/${tent}/archive`);

    await expect(entry(bob, tent)).resolves.toMatchObject({
      state: { _tag: "Active" },
    });
    await expect(seenBy(carol, alice, tent)).resolves.toMatchObject({
      reserver: { displayName: "Bob", id: bob.id },
    });

    const cancelled = await handler(
      request("DELETE", `/wishes/${tent}/reservation`, bob.cookie)
    );

    expect(cancelled.status).toBe(204);
    await expect(entry(bob, tent)).resolves.toBeUndefined();
  });

  it("orders a group active first, then archived, then deleted", async () => {
    const ivy = await signUp("Ivy");
    const jon = await signUp("Jon");
    await befriend(jon, ivy);

    const list = await createWishlist(jon, "Jon's list");
    const gone = await addWish(jon, list, "Gone");
    const kept = await addWish(jon, list, "Kept");
    const live = await addWish(jon, list, "Live");

    // One after the other: the newest Reservation comes first in its state.
    await reserve(ivy, gone, null);
    await reserve(ivy, kept, null);
    await reserve(ivy, live, null);

    await write(jon, "POST", `/wishes/${kept}/archive`, {
      reason: "Received",
    });
    await write(jon, "DELETE", `/wishes/${gone}`);

    const [group] = await reservedOf(ivy);

    expect(
      group?.reservations.map(({ state, wishId }) => [wishId, state._tag])
    ).toStrictEqual([
      [live, "Active"],
      [kept, "Archived"],
      [gone, "WishDeleted"],
    ]);
  });
});

describe("/api/reservations, dismissing", () => {
  it("refuses to dismiss a live Reservation, archived or not, or one that is not mine", async () => {
    const cup = await addWish(alice, wishlistId, "A cup");
    const mug = await addWish(alice, wishlistId, "A mug");
    await reserve(bob, cup, null);
    await reserve(bob, mug, null);
    await write(alice, "POST", `/wishes/${mug}/archive`, {
      reason: "NoLongerWanted",
    });

    const stillLive = { status: 409, tag: "ReservationStillLive" };
    const notFound = { status: 404, tag: "ReservationNotFound" };

    await expect(refusal(await dismiss(bob, cup))).resolves.toStrictEqual(
      stillLive
    );
    await expect(refusal(await dismiss(bob, mug))).resolves.toStrictEqual(
      stillLive
    );

    await write(alice, "DELETE", `/wishes/${cup}`);

    await expect(refusal(await dismiss(carol, cup))).resolves.toStrictEqual(
      notFound
    );
    await expect(
      refusal(await dismiss(bob, UNKNOWN_WISH))
    ).resolves.toStrictEqual(notFound);
  });
});

describe("/api/reservations, a deleted Wish or Wishlist", () => {
  it("keeps a deleted Wish with its comment until I dismiss it", async () => {
    const vase = await addWish(alice, wishlistId, "A vase");
    await reserve(bob, vase, "Blue");
    await write(alice, "DELETE", `/wishes/${vase}`);

    await expect(entry(bob, vase)).resolves.toMatchObject({
      comment: "Blue",
      state: { _tag: "WishDeleted" },
      title: "A vase",
      wishlistName: "Birthday",
    });

    const dismissed = await dismiss(bob, vase);

    expect(dismissed.status).toBe(204);
    await expect(entry(bob, vase)).resolves.toBeUndefined();
    await expect(refusal(await dismiss(bob, vase))).resolves.toStrictEqual({
      status: 404,
      tag: "ReservationNotFound",
    });
  });

  it("keeps every Reservation of a deleted Wishlist, with its name, until dismissed", async () => {
    const kim = await signUp("Kim");
    const lou = await signUp("Lou");
    await befriend(lou, kim);

    const list = await createWishlist(lou, "Christmas");
    const scarf = await addWish(lou, list, "A scarf");
    await reserve(kim, scarf, null);
    await write(lou, "DELETE", `/wishlists/${list}`);

    await expect(entry(kim, scarf)).resolves.toMatchObject({
      state: { _tag: "WishlistDeleted" },
      title: "A scarf",
      wishlistName: "Christmas",
    });

    const dismissed = await dismiss(kim, scarf);

    expect(dismissed.status).toBe(204);
    await expect(reservedOf(kim)).resolves.toStrictEqual([]);
  });
});

describe("/api/reservations, without a Session", () => {
  afterAll(dispose);

  it("answers 401 without a Session", async () => {
    const listed = await handler(request("GET", "/reservations", undefined));

    const dismissed = await dismiss(
      { cookie: "", handle: "", id: "" },
      UNKNOWN_WISH
    );

    expect(listed.status).toBe(401);
    expect(dismissed.status).toBe(401);
  });
});
