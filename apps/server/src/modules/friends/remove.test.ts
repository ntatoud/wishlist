import { Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import {
  Friend,
  FriendRemoval,
  InviteLink,
} from "@wishlist/contracts/friends/friend";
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

const decodeFriends = Schema.decodeUnknownSync(
  Schema.toCodecJson(Schema.Array(Friend))
);

const decodeFriendWishlist = Schema.decodeUnknownSync(
  Schema.toCodecJson(FriendWishlist)
);

const decodeWishlist = Schema.decodeUnknownSync(Schema.toCodecJson(Wishlist));

const decodeWish = Schema.decodeUnknownSync(Schema.toCodecJson(OwnedWish));

const decodeRemoval = Schema.decodeUnknownSync(FriendRemoval);

const decodeId = Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }));

interface User {
  readonly cookie: string;
  readonly handle: string;
  readonly id: string;
}

const request = (
  method: string,
  path: string,
  cookie?: string,
  body?: Readonly<Record<string, string | null>>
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

describe("removing a Friend", () => {
  const { handler, dispose } = lazyWebHandler(() =>
    HttpRouter.toWebHandler(
      AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
      { disableLogger: true }
    )
  );

  const ok = async (req: Request, status = 200) => {
    const response = await handler(req);

    expect(response.status).toBe(status);

    return response;
  };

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
    const link = await ok(
      request("GET", "/friends/invite-link", inviter.cookie)
    );

    const { token } = Schema.decodeUnknownSync(InviteLink)(await link.json());

    await ok(request("POST", `/invites/${token}/accept`, invitee.cookie));
  };

  const createWishlist = async (owner: User) => {
    const created = await ok(
      request("POST", "/wishlists", owner.cookie, {
        currency: "EUR",
        name: "Birthday",
      }),
      201
    );

    return decodeWishlist(await created.json()).id;
  };

  const addWish = async (owner: User, wishlistId: string, title: string) => {
    const response = await ok(
      request("POST", `/wishlists/${wishlistId}/wishes`, owner.cookie, {
        imageUrl: null,
        note: null,
        price: null,
        title,
        url: null,
      }),
      201
    );

    return decodeWish(await response.json()).id;
  };

  const reserve = async (user: User, wishId: string) => {
    await ok(
      request("POST", `/wishes/${wishId}/reservation`, user.cookie, {
        comment: null,
      }),
      201
    );
  };

  const removal = async (user: User, friend: User) => {
    const response = await ok(
      request("GET", `/friends/${friend.handle}/removal`, user.cookie)
    );

    return decodeRemoval(await response.json());
  };

  const remove = async (user: User, friend: User) =>
    await handler(request("DELETE", `/friends/${friend.handle}`, user.cookie));

  const friendIdsOf = async (user: User) => {
    const response = await ok(request("GET", "/friends", user.cookie));

    return decodeFriends(await response.json()).map(({ id }) => id);
  };

  /** The Reservation of `wishId` as `viewer` sees it on its Owner's Wishlist. */
  const seenBy = async (viewer: User, owner: User, wishId: string) => {
    const response = await ok(
      request("GET", `/friends/${owner.handle}/wishlist`, viewer.cookie)
    );

    const { wishlist } = decodeFriendWishlist(await response.json());

    return wishlist?.wishes.find(({ id }) => id === wishId)?.reservation;
  };

  let alice: User;
  let bob: User;
  let carol: User;
  let dave: User;
  // Bob's Wishes that Alice reserved: one live, one he archives, one he deletes.
  let bike = "";
  let book = "";
  let lamp = "";
  // Alice's Wish that Bob reserved.
  let mug = "";
  // Bob's Wish that Carol, his other Friend, reserved.
  let kite = "";

  beforeAll(async () => {
    alice = await signUp("Alice");
    bob = await signUp("Bob");
    carol = await signUp("Carol");
    // Dave is nobody's Friend.
    dave = await signUp("Dave");
    await befriend(alice, bob);
    await befriend(bob, carol);

    const bobs = await createWishlist(bob);
    const alices = await createWishlist(alice);

    bike = await addWish(bob, bobs, "A bike");
    book = await addWish(bob, bobs, "A book");
    lamp = await addWish(bob, bobs, "A lamp");
    kite = await addWish(bob, bobs, "A kite");
    mug = await addWish(alice, alices, "A mug");

    await reserve(alice, bike);
    await reserve(alice, book);
    await reserve(alice, lamp);
    await reserve(bob, mug);
    await reserve(carol, kite);

    await ok(
      request("POST", `/wishes/${book}/archive`, bob.cookie, {
        reason: "Received",
      })
    );
    await ok(request("DELETE", `/wishes/${lamp}`, bob.cookie), 204);
  });

  afterAll(dispose);

  it("counts only the caller's own Reservations on the Friend's Wishes, archived and deleted ones included", async () => {
    await expect(removal(alice, bob)).resolves.toStrictEqual({
      reservations: 3,
    });
    await expect(removal(bob, alice)).resolves.toStrictEqual({
      reservations: 1,
    });
  });

  it("answers 404 to a User who is not the Friend's Friend, and removes nothing", async () => {
    const preview = await handler(
      request("GET", `/friends/${bob.handle}/removal`, dave.cookie)
    );

    const removed = await remove(dave, bob);

    const nobody = await handler(
      request("DELETE", "/friends/nobody", alice.cookie)
    );

    const notAHandle = await handler(
      request("DELETE", "/friends/%00", alice.cookie)
    );

    expect(
      [preview, removed, nobody, notAHandle].map(({ status }) => status)
    ).toStrictEqual([404, 404, 404, 404]);
    await expect(friendIdsOf(bob)).resolves.toContain(alice.id);
  });

  describe("once Alice removes Bob", () => {
    let removedStatus = 0;

    beforeAll(async () => {
      ({ status: removedStatus } = await remove(alice, bob));
    });

    it("answers 204, with no body", () => {
      expect(removedStatus).toBe(204);
    });

    it("leaves neither in the other's Friends, nor their Wishlist in reach", async () => {
      await expect(friendIdsOf(alice)).resolves.not.toContain(bob.id);
      await expect(friendIdsOf(bob)).resolves.not.toContain(alice.id);

      const wishlist = await handler(
        request("GET", `/friends/${bob.handle}/wishlist`, alice.cookie)
      );

      expect(wishlist.status).toBe(404);
    });

    it("answers 404 to removing them again, from either side", async () => {
      const again = await remove(alice, bob);
      const back = await remove(bob, alice);

      expect([again.status, back.status]).toStrictEqual([404, 404]);
    });

    it("keeps the Reservations of Bob's other Friends", async () => {
      await expect(seenBy(carol, bob, kite)).resolves.toMatchObject({
        reserver: { id: carol.id },
      });
    });

    it("brings back no Reservation, either way, when they become Friends again", async () => {
      await befriend(bob, alice);

      await expect(removal(alice, bob)).resolves.toStrictEqual({
        reservations: 0,
      });
      await expect(removal(bob, alice)).resolves.toStrictEqual({
        reservations: 0,
      });
      await expect(seenBy(alice, bob, bike)).resolves.toBeNull();
      await expect(seenBy(bob, alice, mug)).resolves.toBeNull();

      await ok(request("DELETE", `/wishes/${book}/archive`, bob.cookie));

      await expect(seenBy(alice, bob, book)).resolves.toBeNull();
    });
  });

  it.each([
    ["preview removing a Friend", request("GET", "/friends/bob/removal")],
    ["remove a Friend", request("DELETE", "/friends/bob")],
  ])("refuses to %s without a Session", async (_action, req) => {
    const response = await handler(req);

    expect(response.status).toBe(401);
  });
});
