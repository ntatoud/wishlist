import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * `wishlists`. No unique key on `owner_id`: the create service holds the one
 * live Wishlist per User of V0, so V1 lifts it by removing that check. Deleting
 * is soft (`deleted_at`), so a Reservation can leave its reserver a trace.
 */
export const createWishlists = Effect.gen(function* createWishlists() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("wishlists")
      .addColumn("id", "uuid", (column) =>
        column.notNull().defaultTo(sql`uuidv7()`)
      )
      .addColumn("owner_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("name", "text", (column) => column.notNull())
      .addColumn("currency", "text", (column) =>
        column.notNull().defaultTo("EUR")
      )
      .addColumn("deleted_at", "timestamptz")
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addColumn("updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("wishlists_pkey", ["id"])
  );

  yield* execute(
    schema
      .createIndex("wishlists_owner_idx")
      .on("wishlists")
      .columns(["owner_id"])
  );
});
