import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import {
  FriendWishlistHeader,
  FriendWishlistSummary,
} from "@wishlist/contracts/wishlists/friend-wishlist";
import { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";
import { eventDateColumn } from "#/modules/wishlists/lib/queries.ts";
import { updatedSinceReserved } from "#/modules/wishlists/lib/reservation-queries.ts";
import { wishColumns } from "#/modules/wishlists/lib/wish-queries.ts";
import {
  isPast,
  liveWishlistsInOrder,
} from "#/modules/wishlists/lib/wishlist-order.ts";

/** The Wishes of `wishlistId` a Friend sees, each with its Reservation. */
const visibleWishesQuery = (wishlistId: string) =>
  db
    .selectFrom("wishes")
    .leftJoin("reservations", "reservations.wishId", "wishes.id")
    .leftJoin("users", "users.id", "reservations.userId")
    .select(wishColumns.map((column) => `wishes.${column}` as const))
    .select([
      "reservations.comment as reservationComment",
      "users.displayName as reserverDisplayName",
      "users.id as reserverId",
      updatedSinceReserved,
    ])
    .where("wishes.wishlistId", "=", wishlistId)
    .where("wishes.deletedAt", "is", null)
    .where("wishes.archivedAt", "is", null)
    // uuidv7 ids grow with time: they break a tie of `created_at`.
    .orderBy("wishes.createdAt", "desc")
    .orderBy("wishes.id", "desc");

/** The first live Wishlist of `ownerId` in the order of the list: narrow it with a `where`. */
const firstHeader = (ownerId: string) =>
  liveWishlistsInOrder(ownerId).select(["id", "name", "currency"]).limit(1);

/**
 * The queries of a Friend's Wishlists: what any Friend of its Owner may read.
 * A SqlError, or a row that does not decode, is a defect.
 */
export const makeFriendWishlistQueries = Effect.gen(
  function* makeFriendWishlistQueries() {
    const execute = yield* executor;

    const liveWishlistsOf = SqlSchema.findAll({
      Request: Schema.String,
      Result: FriendWishlistSummary,
      execute: (ownerId) =>
        execute(
          liveWishlistsInOrder(ownerId).select([
            "id",
            "name",
            "currency",
            eventDateColumn,
            isPast,
          ])
        ),
    });

    const firstLiveWishlistOf = SqlSchema.findOneOption({
      Request: Schema.String,
      Result: FriendWishlistHeader,
      execute: (ownerId) => execute(firstHeader(ownerId)),
    });

    const liveWishlistOf = SqlSchema.findOneOption({
      Request: Schema.Struct({ id: Schema.String, ownerId: Schema.String }),
      Result: FriendWishlistHeader,
      execute: ({ id, ownerId }) =>
        execute(firstHeader(ownerId).where("id", "=", id)),
    });

    // Neither deleted nor archived: an archived Wish has left the Wishlist.
    const visibleWishesOf = SqlSchema.findAll({
      Request: Schema.String,
      // A Friend's Wish with who reserved it, before the caller is told
      // apart: a plain struct, to spread into a `FriendWish`.
      Result: Schema.Struct({
        ...OwnedWish.fields,
        reservationComment: Schema.NullOr(Schema.String),
        reserverDisplayName: Schema.NullOr(Schema.String),
        reserverId: Schema.NullOr(Schema.String),
        updatedSinceReserved: Schema.NullOr(Schema.Boolean),
      }),
      execute: (wishlistId) => execute(visibleWishesQuery(wishlistId)),
    });

    return {
      firstLiveWishlistOf: (ownerId: string) =>
        firstLiveWishlistOf(ownerId).pipe(Effect.orDie),
      liveWishlistOf: (ownerId: string, id: string) =>
        liveWishlistOf({ id, ownerId }).pipe(Effect.orDie),
      liveWishlistsOf: (ownerId: string) =>
        liveWishlistsOf(ownerId).pipe(Effect.orDie),
      visibleWishesOf: (wishlistId: string) =>
        visibleWishesOf(wishlistId).pipe(Effect.orDie),
    };
  }
);
