import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

/** A Wish as a Friend reads it, before its Reservation is joined. */
const VisibleWish = Schema.Struct({
  contentUpdatedAt: Schema.DateTimeUtcFromDate,
  createdAt: Schema.DateTimeUtcFromDate,
  id: Schema.String,
  imageUrl: Schema.NullOr(Schema.String),
  note: Schema.NullOr(Schema.String),
  price: Schema.NullOr(Schema.Finite),
  title: Schema.String,
  url: Schema.NullOr(Schema.String),
});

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
      Result: VisibleWish,
      execute: (wishlistId) =>
        execute(
          db
            .selectFrom("wishes")
            .select([
              "id",
              "title",
              "url",
              "imageUrl",
              "price",
              "note",
              "createdAt",
              "contentUpdatedAt",
            ])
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
