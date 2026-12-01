import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { MyReservation } from "@wishlist/contracts/wishlists/reservation";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const ByUser = Schema.Struct({ userId: Schema.String, wishId: Schema.String });

const Written = Schema.Struct({
  ...ByUser.fields,
  comment: Schema.NullOr(Schema.String),
});

/**
 * The queries of Reservations. A SqlError, or a row that does not decode, is
 * a defect.
 */
export const makeReservationQueries = Effect.gen(
  function* makeReservationQueries() {
    const execute = yield* executor;

    // A live Wish on a live Wishlist: its Owner, whether it is archived, and
    // who reserved it.
    const liveWish = SqlSchema.findOneOption({
      Request: Schema.String,
      Result: Schema.Struct({
        archived: Schema.Boolean,
        ownerId: Schema.String,
        reserverId: Schema.NullOr(Schema.String),
      }),
      execute: (wishId) =>
        execute(
          db
            .selectFrom("wishes")
            .innerJoin("wishlists", "wishlists.id", "wishes.wishlistId")
            .leftJoin("reservations", "reservations.wishId", "wishes.id")
            .select((eb) => [
              eb("wishes.archivedAt", "is not", null).as("archived"),
              "wishlists.ownerId",
              "reservations.userId as reserverId",
            ])
            .where("wishes.id", "=", wishId)
            .where("wishes.deletedAt", "is", null)
            .where("wishlists.deletedAt", "is", null)
        ),
    });

    // The primary key settles a race: of two inserts, one writes no row.
    const insert = SqlSchema.findOneOption({
      Request: Written,
      Result: MyReservation,
      execute: (values) =>
        execute(
          db
            .insertInto("reservations")
            .values(values)
            .onConflict((conflict) => conflict.column("wishId").doNothing())
            .returning(["wishId", "comment"])
        ),
    });

    const updateComment = SqlSchema.findOneOption({
      Request: Written,
      Result: MyReservation,
      execute: ({ comment, userId, wishId }) =>
        execute(
          db
            .updateTable("reservations")
            .set({ comment, updatedAt: new Date() })
            .where("wishId", "=", wishId)
            .where("userId", "=", userId)
            .returning(["wishId", "comment"])
        ),
    });

    const remove = SqlSchema.findOneOption({
      Request: ByUser,
      Result: Schema.Struct({ wishId: Schema.String }),
      execute: ({ userId, wishId }) =>
        execute(
          db
            .deleteFrom("reservations")
            .where("wishId", "=", wishId)
            .where("userId", "=", userId)
            .returning("wishId")
        ),
    });

    return {
      insert: (values: typeof Written.Type) =>
        insert(values).pipe(Effect.orDie),
      liveWish: (wishId: string) => liveWish(wishId).pipe(Effect.orDie),
      remove: (byUser: typeof ByUser.Type) => remove(byUser).pipe(Effect.orDie),
      updateComment: (values: typeof Written.Type) =>
        updateComment(values).pipe(Effect.orDie),
    };
  }
);
