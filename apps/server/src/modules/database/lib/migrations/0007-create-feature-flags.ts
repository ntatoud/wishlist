import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * `feature_flags`, one row per Feature flag an Admin has turned on or off. A
 * flag without a row is off; a row whose name no flag has any more is ignored
 * (ADR 0008).
 */
export const createFeatureFlags = Effect.gen(function* createFeatureFlags() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("feature_flags")
      .addColumn("name", "text", (column) => column.primaryKey())
      .addColumn("enabled", "boolean", (column) => column.notNull())
      .addColumn("updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
  );
});
