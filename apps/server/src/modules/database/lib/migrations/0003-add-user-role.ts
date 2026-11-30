import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * The Role of a User (ADR 0003): `null` for none, or `admin`, the only Role.
 * Sign-up leaves it `null`.
 */
export const addUserRole = Effect.gen(function* addUserRole() {
  const execute = yield* executor;

  yield* execute(
    schema
      .alterTable("users")
      .addColumn("role", "text", (column) =>
        column.check(sql`role = 'admin'`)
      )
  );
});
