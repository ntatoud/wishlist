import { Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { Friend } from "@wishlist/contracts/friends/friend";
import { FriendWishlist } from "@wishlist/contracts/wishlists/friend-wishlist";
import { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { Wishlist } from "@wishlist/contracts/wishlists/wishlist";

import { AppLayer } from "#/app.ts";
import {
  apiRequest,
  befriendUsers,
  cookiesOf,
  lazyWebHandler,
  SeededDatabase,
  signInRequest,
  signUpUser,
  TEST_PASSWORD,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";
import type { TestUser } from "#/modules/testing/index.ts";

const decodeWishlistId = Schema.decodeUnknownSync(Schema.toCodecJson(Wishlist));

const decodeWishId = Schema.decodeUnknownSync(Schema.toCodecJson(OwnedWish));

const decodeFriends = Schema.decodeUnknownSync(
  Schema.toCodecJson(Schema.Array(Friend))
);

const decodeShared = Schema.decodeUnknownSync(
  Schema.toCodecJson(FriendWishlist)
);

const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  )
);

/** The answer to `request`, after checking its status. */
const expectStatus = async (request: Request, status: number) => {
  const response = await handler(request);

  expect(response.status).toBe(status);

  return response;
};

const join = async (handle: string) => await signUpUser(handler, handle);

const deleteMe = (cookie: string, password: string) =>
  apiRequest("POST", "/auth/me/delete", cookie, { password });

const makeFriends = async (inviter: TestUser, invitee: TestUser) => {
  await befriendUsers(handler, inviter, invitee);
};

const wishesOf = async (owner: TestUser, titles: readonly string[]) => {
  const created = await expectStatus(
    apiRequest("POST", "/wishlists", owner.cookie, {
      currency: "EUR",
      name: "Birthday",
    }),
    201
  );

  const { id: wishlistId } = decodeWishlistId(await created.json());

  return await Promise.all(
    titles.map(async (title) => {
      const wish = await expectStatus(
        apiRequest("POST", `/wishlists/${wishlistId}/wishes`, owner.cookie, {
          imageUrl: null,
          note: null,
          price: null,
          title,
          url: null,
        }),
        201
      );

      return decodeWishId(await wish.json()).id;
    })
  );
};

const reserveWish = async (reserver: TestUser, wishId: string) => {
  await expectStatus(
    apiRequest("POST", `/wishes/${wishId}/reservation`, reserver.cookie, {
      comment: null,
    }),
    201
  );
};

const friendHandlesOf = async (member: TestUser) => {
  const response = await expectStatus(
    apiRequest("GET", "/friends", member.cookie),
    200
  );

  return decodeFriends(await response.json()).map(({ handle }) => handle);
};

/** Who reserved `wishId`, as `viewer`, a Friend of `owner`, sees it. */
const reserverSeenBy = async (
  viewer: TestUser,
  owner: TestUser,
  wishId: string
) => {
  const response = await expectStatus(
    apiRequest("GET", `/friends/${owner.handle}/wishlist`, viewer.cookie),
    200
  );

  const { wishlist } = decodeShared(await response.json());

  return wishlist?.wishes.find(({ id }) => id === wishId)?.reservation;
};

describe("deleting oneself with a wrong password", () => {
  let zoe: TestUser;

  beforeAll(async () => {
    zoe = await join("zoe");
  });

  it("answers 403 WrongPassword and changes nothing", async () => {
    const response = await handler(deleteMe(zoe.cookie, "not my password"));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      _tag: "WrongPassword",
    });

    await expectStatus(apiRequest("GET", "/auth/me", zoe.cookie), 200);
    await expectStatus(
      signInRequest({ email: zoe.email, password: TEST_PASSWORD }),
      200
    );
  });

  it("answers 400 to an empty password", async () => {
    const response = await handler(deleteMe(zoe.cookie, ""));

    expect(response.status).toBe(400);
    await expectStatus(apiRequest("GET", "/auth/me", zoe.cookie), 200);
  });
});

describe("once Ann deletes herself", () => {
  // Ann and Ben are Friends, Ben and Cal too. Ann reserved Ben's bike, Ben
  // reserved Ann's mug, Cal reserved Ben's kite.
  let ann: TestUser;
  let ben: TestUser;
  let cal: TestUser;
  let bike = "";
  let kite = "";
  let otherSession = "";
  let deleted: Response;

  beforeAll(async () => {
    ann = await join("ann");
    ben = await join("ben");
    cal = await join("cal");
    await makeFriends(ann, ben);
    await makeFriends(ben, cal);

    [bike = "", kite = ""] = await wishesOf(ben, ["A bike", "A kite"]);
    const [mug = ""] = await wishesOf(ann, ["A mug"]);

    await reserveWish(ann, bike);
    await reserveWish(ben, mug);
    await reserveWish(cal, kite);

    otherSession = cookiesOf(
      await expectStatus(
        signInRequest({ email: ann.email, password: TEST_PASSWORD }),
        200
      )
    );

    deleted = await handler(deleteMe(ann.cookie, TEST_PASSWORD));
  });

  it("answers 204 and clears the Session cookie", () => {
    expect(deleted.status).toBe(204);
    expect(deleted.headers.getSetCookie().join("\n")).toMatch(/Max-Age=0/u);
  });

  it("ends every one of her Sessions", async () => {
    const statuses = await Promise.all(
      [ann.cookie, otherSession].map(async (cookie) => {
        const response = await handler(apiRequest("GET", "/auth/me", cookie));

        return response.status;
      })
    );

    expect(statuses).toStrictEqual([401, 401]);
  });

  it("refuses her email and password at Sign-in", async () => {
    const response = await handler(
      signInRequest({ email: ann.email, password: TEST_PASSWORD })
    );

    expect(response.status).not.toBe(200);
  });

  it("ends her Friendships", async () => {
    await expect(friendHandlesOf(ben)).resolves.toStrictEqual(["cal"]);
    await expectStatus(
      apiRequest("GET", `/friends/${ann.handle}`, ben.cookie),
      404
    );
  });

  it("cancels her Reservations on her Friends' Wishes, and keeps others'", async () => {
    await expect(reserverSeenBy(cal, ben, bike)).resolves.toBeNull();
    await expect(reserverSeenBy(cal, ben, kite)).resolves.toMatchObject({
      reserver: { id: cal.id },
    });
  });

  it("deletes her Wishlists with the Reservations on them, leaving no trace", async () => {
    const reserved = await expectStatus(
      apiRequest("GET", "/reservations", ben.cookie),
      200
    );

    await expect(reserved.json()).resolves.toStrictEqual([]);
  });

  it("frees her Handle and her email", async () => {
    const again = await join("ann");

    expect(again.id).not.toBe(ann.id);
    expect(again.handle).toBe(ann.handle);
  });
});

describe("deleting oneself, without a Session", () => {
  afterAll(dispose);

  it("answers 401", async () => {
    const response = await handler(
      apiRequest("POST", "/auth/me/delete", undefined, {
        password: TEST_PASSWORD,
      })
    );

    expect(response.status).toBe(401);
  });
});

const { handler: seededHandler, dispose: disposeSeeded } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([SeededDatabase, TestEnv])),
    { disableLogger: true }
  )
);

describe("an Admin deleting themselves", () => {
  afterAll(disposeSeeded);

  it("deletes the last Admin like any User", async () => {
    const signedIn = await seededHandler(
      signInRequest({ email: "admin@wishlist.dev" })
    );

    const cookie = cookiesOf(signedIn);

    const response = await seededHandler(
      deleteMe(cookie, "wishlist-dev-password")
    );

    expect(response.status).toBe(204);

    const again = await seededHandler(
      signInRequest({ email: "admin@wishlist.dev" })
    );

    expect(again.status).not.toBe(200);
  });
});
