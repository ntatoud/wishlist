import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * `reservations`, at most one per Wish: `wish_id` is the primary key, so of
 * two Users reserving one Wish at once the database lets one through. Deleting
 * a Wish is soft and keeps its Reservation, for the reserver to dismiss; a
 * hard delete of the row still takes it along.
 */
export const createReservations = Effect.gen(function* createReservations() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("reservations")
      .addColumn("wish_id", "uuid", (column) =>
        column.notNull().references("wishes.id").onDelete("cascade")
      )
      .addColumn("user_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("comment", "text")
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addColumn("updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("reservations_pkey", ["wish_id"])
  );

  // The Wishes a User reserved, for the Reserved page.
  yield* execute(
    schema
      .createIndex("reservations_user_idx")
      .on("reservations")
      .columns(["user_id"])
  );
});
