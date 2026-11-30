import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";
import { wishColumns } from "#/modules/wishlists/lib/wish-queries.ts";

/**
 * The queries of a Friend's Wishlist: what any Friend of its Owner may read.
 * A SqlError, or a row that does not decode, is a defect.
 */
export const makeFriendWishlistQueries = Effect.gen(
  function* makeFriendWishlistQueries() {
    const execute = yield* executor;

    // While one Wishlist per User holds, the oldest live one is the only one.
    const liveWishlistOf = SqlSchema.findOneOption({
      Request: Schema.String,
      Result: Schema.Struct({
        currency: Schema.String,
        id: Schema.String,
        name: Schema.String,
      }),
      execute: (ownerId) =>
        execute(
          db
            .selectFrom("wishlists")
            .select(["id", "name", "currency"])
            .where("ownerId", "=", ownerId)
            .where("deletedAt", "is", null)
            .orderBy("createdAt")
            .limit(1)
        ),
    });

    // Neither deleted nor archived: an archived Wish has left the Wishlist.
    const visibleWishesOf = SqlSchema.findAll({
      Request: Schema.String,
      // A Friend's Wish before its Reservation is joined: a plain struct, to
      // spread into a `FriendWish`.
      Result: Schema.Struct(OwnedWish.fields),
      execute: (wishlistId) =>
        execute(
          db
            .selectFrom("wishes")
            .select(wishColumns)
            .where("wishlistId", "=", wishlistId)
            .where("deletedAt", "is", null)
            .where("archivedAt", "is", null)
            // uuidv7 ids grow with time: they break a tie of `created_at`.
            .orderBy("createdAt", "desc")
            .orderBy("id", "desc")
        ),
    });

    return {
      liveWishlistOf: (ownerId: string) =>
        liveWishlistOf(ownerId).pipe(Effect.orDie),
      visibleWishesOf: (wishlistId: string) =>
        visibleWishesOf(wishlistId).pipe(Effect.orDie),
    };
  }
);
