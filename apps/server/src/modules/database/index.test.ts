import { PgliteClient } from "@effect/sql-pglite";
import { assert, describe, it } from "@effect/vitest";
import { ConfigProvider, Duration, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";

import { Database, migrate, nameTransforms } from "#/modules/database/index.ts";

const Pglite = PgliteClient.layer(nameTransforms).pipe(Layer.orDie);

// No server listens on port 1: the connection is refused at once.
const unreachableUrl = "postgres://wishlist:s3cret@127.0.0.1:1/wishlist";

describe("database", () => {
  it.effect(
    "migrate creates the tables, and running it again changes nothing",
    () =>
      Effect.gen(function* migratesOnce() {
        const sql = yield* SqlClient.SqlClient;

        yield* migrate;
        yield* migrate;

        const tables = yield* sql<{ readonly tableName: string }>`
          SELECT table_name FROM information_schema.tables
          WHERE table_schema = 'public' ORDER BY table_name`;

        const applied = yield* sql<{ readonly migrationId: number }>`
          SELECT migration_id FROM effect_sql_migrations`;

        assert.deepStrictEqual(
          tables.map(({ tableName }) => tableName),
          [
            "auth_credentials",
            "auth_identifiers",
            "auth_passwords",
            "auth_pending",
            "auth_proofs",
            "auth_sessions",
            "effect_sql_migrations",
            "placeholders",
            "users",
          ]
        );
        assert.deepStrictEqual(
          applied.map(({ migrationId }) => migrationId),
          [1, 2]
        );
      }).pipe(Effect.provide(Pglite)),
    Duration.toMillis(Duration.seconds(30))
  );

  it.effect(
    "fails with DatabaseUnreachable, the password masked, when Postgres refuses",
    () =>
      Effect.gen(function* failsUnreachable() {
        const error = yield* Layer.build(Database).pipe(
          Effect.scoped,
          Effect.provide(
            ConfigProvider.layer(
              ConfigProvider.fromEnvRecord({ DATABASE_URL: unreachableUrl })
            )
          ),
          Effect.flip
        );

        assert.strictEqual(error._tag, "DatabaseUnreachable");
        assert.include(
          error.message,
          "postgres://wishlist:***@127.0.0.1:1/wishlist"
        );
        assert.notInclude(error.message, "s3cret");
      })
  );
});
