import { Effect } from "effect";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * Secret Wishes: a row of `wishes` whose `added_by_id` names the Friend who
 * added it; null for the Owner's own Wishes. A Secret Wish shares the Wish's
 * columns, its Reservation and its traces, so it lives in the same table;
 * every query the Owner runs leaves these rows out.
 *
 * Deleting the User deletes the row, its Reservation along with it, so no row
 * is ever left without its creator to turn into an Owner's Wish. Migration
 * 0012 keeps the row instead, deleted, for another Friend's Reservation.
 */
export const addSecretWishes = Effect.gen(function* addSecretWishes() {
  const execute = yield* executor;

  yield* execute(
    schema
      .alterTable("wishes")
      .addColumn("added_by_id", "uuid", (column) =>
        column.references("users.id").onDelete("cascade")
      )
  );

  // A creator's Secret Wishes, for a Friendship's end and a User's delete.
  yield* execute(
    schema
      .createIndex("wishes_added_by_idx")
      .on("wishes")
      .columns(["added_by_id"])
      .where("added_by_id", "is not", null)
  );
});
