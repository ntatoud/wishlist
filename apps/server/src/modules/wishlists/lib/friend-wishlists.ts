import { Context, Effect, Layer, Option } from "effect";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import type {
  FriendWishlist,
  FriendWishlistHeader,
  FriendWishlistList,
  OpenedFriendWishlist,
} from "@wishlist/contracts/wishlists/friend-wishlist";

import { Friends } from "#/modules/friends/index.ts";
import { makeFriendWishlistQueries } from "#/modules/wishlists/lib/friend-wishlist-queries.ts";

type NotFound = typeof FriendNotFound.Type;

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
 * A Friend's Wishlists, as the caller sees them: only a Friend reads them, so
 * another User, the Owner included, is not found. So is a Wishlist that is
 * deleted, unknown, another Owner's or outside the caller's Audience, with the
 * same error: the caller cannot tell these cases apart.
 */
export class FriendWishlists extends Context.Service<
  FriendWishlists,
  {
    readonly read: (
      userId: string,
      handle: string
    ) => Effect.Effect<typeof FriendWishlist.Type, NotFound>;
    readonly list: (
      userId: string,
      handle: string
    ) => Effect.Effect<typeof FriendWishlistList.Type, NotFound>;
    readonly open: (
      userId: string,
      handle: string,
      id: string
    ) => Effect.Effect<typeof OpenedFriendWishlist.Type, NotFound>;
  }
>()("@wishlist/server/wishlists/FriendWishlists") {
  static readonly layer = Layer.effect(
    FriendWishlists,
    Effect.gen(function* layer() {
      const queries = yield* makeFriendWishlistQueries;
      const friends = yield* Friends;

      const ownerOf = (userId: string, handle: string) =>
        friends.friend(userId, handle).pipe(
          Effect.map(({ displayName, handle: ownerHandle, id }) => ({
            displayName,
            handle: ownerHandle,
            id,
          }))
        );

      // The Wishlist with its Wishes as `userId` sees them, or null.
      const withWishes = Effect.fn("FriendWishlists.withWishes")(
        function* withWishes(
          userId: string,
          wishlist: Option.Option<typeof FriendWishlistHeader.Type>
        ) {
          if (Option.isNone(wishlist)) {
            return null;
          }

          const wishes = yield* queries.visibleWishesOf(wishlist.value.id);

          return {
            ...wishlist.value,
            wishes: wishes.map((wish) => friendWish(userId, wish)),
          };
        }
      );

      const read = Effect.fn("FriendWishlists.read")(function* read(
        userId: string,
        handle: string
      ) {
        const owner = yield* ownerOf(userId, handle);

        const first = yield* queries.firstLiveWishlistOf({
          ownerId: owner.id,
          viewerId: userId,
        });

        return { owner, wishlist: yield* withWishes(userId, first) };
      });

      const list = Effect.fn("FriendWishlists.list")(function* list(
        userId: string,
        handle: string
      ) {
        const owner = yield* ownerOf(userId, handle);

        return {
          owner,
          wishlists: yield* queries.liveWishlistsOf({
            ownerId: owner.id,
            viewerId: userId,
          }),
        };
      });

      const open = Effect.fn("FriendWishlists.open")(function* open(
        userId: string,
        handle: string,
        id: string
      ) {
        const owner = yield* ownerOf(userId, handle);

        const wishlist = yield* withWishes(
          userId,
          yield* queries.liveWishlistOf({
            id,
            ownerId: owner.id,
            viewerId: userId,
          })
        );

        if (wishlist === null) {
          return yield* Effect.fail(FriendNotFound.make({}));
        }

        return { owner, wishlist };
      });

      return FriendWishlists.of({ list, open, read });
    })
  ).pipe(Layer.provide(Friends.layer));
}
