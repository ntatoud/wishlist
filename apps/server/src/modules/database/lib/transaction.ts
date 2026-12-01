import { Effect } from "effect";
import type { SqlClient } from "effect/sql";

/**
 * Runs `effect` in one transaction of `sql`, for the second argument of an
 * `Effect.fn`. A SqlError is a defect, as everywhere else.
 */
export const inTransaction =
  (sql: SqlClient.SqlClient) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>) =>
    sql.withTransaction(effect).pipe(Effect.catchTag("SqlError", Effect.die));
