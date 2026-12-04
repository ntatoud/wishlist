/**
 * The database.
 *
 * - `Database`: Postgres at DATABASE_URL, as the server uses it: it runs no
 *   migration, the build does (ADR 0014).
 * - `MigratedDatabase`: Postgres at DATABASE_URL, every pending migration
 *   applied, for the build and the scripts. Fails with `DatabaseUnreachable`
 *   when it cannot connect.
 * - `db`: the Kysely query builder, typed by the schema. Run its queries with
 *   `executor` from `@wishlist/effect-kysely/kysely`.
 * - `migrate`: applies every pending migration on the SqlClient in context,
 *   for a client built elsewhere (tests).
 * - `replaceDataOnce`: empties every table and fills it again, once, on the
 *   copy of production a Deploy Preview starts from.
 * - `inTransaction`: runs an `Effect.fn` body in one transaction of a
 *   SqlClient, a SqlError as a defect.
 * - `makeCountOf`: makes a count of an Owner's rows, for a limit per User.
 * - `makeLockUser`: makes a lock on a User's row, held until the transaction
 *   ends, for a limit per User that two writes could race past.
 * - `countColumn`, `makeCountRows`: selects `count(*)` as an int, and makes
 *   `countRows`, which runs such a query and answers the count.
 * - `nameTransforms`: the snake_case/camelCase transforms every SqlClient of
 *   this database uses.
 */
export {
  Database,
  DatabaseUnreachable,
  MigratedDatabase,
} from "#/modules/database/lib/client.ts";

export { db } from "#/modules/database/lib/db.ts";

export { migrate } from "#/modules/database/lib/migrations.ts";

export { inTransaction } from "#/modules/database/lib/transaction.ts";

export { makeCountOf } from "#/modules/database/lib/count-of.ts";

export { makeLockUser } from "#/modules/database/lib/lock-user.ts";

export {
  countColumn,
  makeCountRows,
} from "#/modules/database/lib/count-rows.ts";

export { nameTransforms } from "#/modules/database/lib/names.ts";

export { replaceDataOnce } from "#/modules/database/lib/replace-data.ts";
