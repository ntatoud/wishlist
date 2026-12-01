import { Context, Effect, Layer, Option } from "effect";

import type { FriendNotFound } from "@wishlist/contracts/friends/friend";
import { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import type { FriendWishlist } from "@wishlist/contracts/wishlists/friend-wishlist";

import { Friends } from "#/modules/friends/index.ts";
import { makeFriendWishlistQueries } from "#/modules/wishlists/lib/friend-wishlist-queries.ts";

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
            wishes: wishes.map(
              ({
                reservationComment,
                reserverDisplayName,
                reserverId,
                updatedSinceReserved,
                ...wish
              }) => {
                const isMine = reserverId === userId;

                return FriendWish.make({
                  ...wish,
                  reservation:
                    reserverId === null || reserverDisplayName === null
                      ? null
                      : {
                          comment: reservationComment,
                          isMine,
                          reserver: {
                            displayName: reserverDisplayName,
                            id: reserverId,
                          },
                          // Only the reserver is told the Wish changed.
                          updatedSinceReserved:
                            isMine && updatedSinceReserved === true,
                        },
                });
              }
            ),
          },
        };
      });

      return FriendWishlists.of({ read });
    })
  ).pipe(Layer.provide(Friends.layer));
}
