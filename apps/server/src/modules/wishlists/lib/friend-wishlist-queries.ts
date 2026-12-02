import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import {
  FriendWishlistHeader,
  FriendWishlistSummary,
} from "@wishlist/contracts/wishlists/friend-wishlist";
import { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";
import { inV1Order, isPast, todayUtc } from "#/modules/wishlists/lib/order.ts";
import {
  eventDateColumn,
  liveWishlists,
} from "#/modules/wishlists/lib/queries.ts";
import { updatedSinceReserved } from "#/modules/wishlists/lib/reservation-queries.ts";
import { wishColumns } from "#/modules/wishlists/lib/wish-queries.ts";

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

/** The Owner whose Wishlists to read, on `today`, a `YYYY-MM-DD` date. */
const OwnerOn = Schema.Struct({ ownerId: Schema.String, today: Schema.String });

/**
 * The first live Wishlist of `ownerId` in V1's order on `today`: narrow it
 * with a `where`.
 */
const firstHeader = ({ ownerId, today }: typeof OwnerOn.Type) =>
  liveWishlists(ownerId)
    .select(["id", "name", "currency"])
    .$call(inV1Order(today))
    .limit(1);

/**
 * The queries of a Friend's Wishlists: what any Friend of its Owner may read.
 * A SqlError, or a row that does not decode, is a defect.
 */
export const makeFriendWishlistQueries = Effect.gen(
  function* makeFriendWishlistQueries() {
    const execute = yield* executor;

    const liveWishlistsOf = SqlSchema.findAll({
      Request: OwnerOn,
      Result: FriendWishlistSummary,
      execute: ({ ownerId, today }) =>
        execute(
          liveWishlists(ownerId)
            .select(["id", "name", "currency", eventDateColumn, isPast(today)])
            .$call(inV1Order(today))
        ),
    });

    const firstLiveWishlistOf = SqlSchema.findOneOption({
      Request: OwnerOn,
      Result: FriendWishlistHeader,
      execute: (owner) => execute(firstHeader(owner)),
    });

    const liveWishlistOf = SqlSchema.findOneOption({
      Request: Schema.Struct({ ...OwnerOn.fields, id: Schema.String }),
      Result: FriendWishlistHeader,
      execute: ({ id, ...owner }) =>
        execute(firstHeader(owner).where("id", "=", id)),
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
        todayUtc.pipe(
          Effect.flatMap((on) => firstLiveWishlistOf({ ownerId, today: on })),
          Effect.orDie
        ),
      liveWishlistOf: (ownerId: string, id: string) =>
        todayUtc.pipe(
          Effect.flatMap((on) => liveWishlistOf({ id, ownerId, today: on })),
          Effect.orDie
        ),
      liveWishlistsOf: (ownerId: string) =>
        todayUtc.pipe(
          Effect.flatMap((on) => liveWishlistsOf({ ownerId, today: on })),
          Effect.orDie
        ),
      visibleWishesOf: (wishlistId: string) =>
        visibleWishesOf(wishlistId).pipe(Effect.orDie),
    };
  }
);
