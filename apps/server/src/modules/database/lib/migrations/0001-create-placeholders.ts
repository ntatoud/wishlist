import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

// A placeholder table, to replace with the first real one.
export const createPlaceholders = Effect.gen(function* createPlaceholders() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("placeholders")
      .addColumn("id", "uuid", (column) =>
        column.notNull().defaultTo(sql`gen_random_uuid()`)
      )
      .addColumn("label", "text", (column) => column.notNull())
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("placeholders_pkey", ["id"])
  );
});
