import { Context, Effect, Layer, Option } from "effect";

import type { FriendNotFound } from "@wishlist/contracts/friends/friend";
import { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import type { FriendWishlist } from "@wishlist/contracts/wishlists/friend-wishlist";

import { Friends } from "#/modules/friends/index.ts";
import { makeFriendWishlistQueries } from "#/modules/wishlists/lib/friend-wishlist-queries.ts";

type WishRow = Effect.Success<
  ReturnType<
    Effect.Success<typeof makeFriendWishlistQueries>["visibleWishesOf"]
  >
>[number];

/** The Wish as `userId` sees it: only the reserver is told it changed. */
const friendWish = (
  userId: string,
  {
    reservationComment,
    reserverDisplayName,
    reserverId,
    updatedSinceReserved,
    ...wish
  }: WishRow
) => {
  const isMine = reserverId === userId;

  return FriendWish.make({
    ...wish,
    reservation:
      reserverId === null || reserverDisplayName === null
        ? null
        : {
            comment: reservationComment,
            isMine,
            reserver: { displayName: reserverDisplayName, id: reserverId },
            updatedSinceReserved: isMine && updatedSinceReserved === true,
          },
  });
};

/**
 * The Wishlist of a Friend, as the caller sees it: only a Friend reads it, so
 * another User, the Owner included, is not found.
 */
export class FriendWishlists extends Context.Service<
  FriendWishlists,
  {
    readonly read: (
      userId: string,
      handle: string
    ) => Effect.Effect<typeof FriendWishlist.Type, typeof FriendNotFound.Type>;
  }
>()("@wishlist/server/wishlists/FriendWishlists") {
  static readonly layer = Layer.effect(
    FriendWishlists,
    Effect.gen(function* layer() {
      const queries = yield* makeFriendWishlistQueries;
      const friends = yield* Friends;

      const read = Effect.fn("FriendWishlists.read")(function* read(
        userId: string,
        handle: string
      ) {
        const {
          displayName,
          handle: ownerHandle,
          id: ownerId,
        } = yield* friends.friend(userId, handle);

        const owner = { displayName, handle: ownerHandle, id: ownerId };
        const wishlist = yield* queries.liveWishlistOf(ownerId);

        if (Option.isNone(wishlist)) {
          return { owner, wishlist: null };
        }

        const wishes = yield* queries.visibleWishesOf(wishlist.value.id);

        return {
          owner,
          wishlist: {
            ...wishlist.value,
            wishes: wishes.map((wish) => friendWish(userId, wish)),
          },
        };
      });

      return FriendWishlists.of({ read });
    })
  ).pipe(Layer.provide(Friends.layer));
}
