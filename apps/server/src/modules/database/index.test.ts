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
            "feature_flags",
            "friendships",
            "reservations",
            "users",
            "wishes",
            "wishlists",
          ]
        );
        assert.deepStrictEqual(
          applied.map(({ migrationId }) => migrationId),
          [1, 2, 3, 4, 5, 6, 7]
        );
      }).pipe(Effect.provide(Pglite)),
    Duration.toMillis(Duration.seconds(30))
  );

  it.effect(
    "a User's role is null or admin, nothing else",
    () =>
      Effect.gen(function* checksRole() {
        const sql = yield* SqlClient.SqlClient;

        yield* migrate;

        const insert = (handle: string, role: string | null) => sql`
          INSERT INTO users (email, display_name, handle, auth_revision, role)
          VALUES (${`${handle}@example.com`}, 'Someone', ${handle}, 'r1', ${role})`;

        yield* insert("none", null);
        yield* insert("admin", "admin");

        const refused = yield* insert("super", "superuser").pipe(Effect.flip);

        assert.strictEqual(refused._tag, "SqlError");
      }).pipe(Effect.provide(Pglite)),
    Duration.toMillis(Duration.seconds(30))
  );

  it.effect(
    "a User's Handle is unique and lowercase",
    () =>
      Effect.gen(function* checksHandle() {
        const sql = yield* SqlClient.SqlClient;

        yield* migrate;

        const insert = (email: string, handle: string) => sql`
          INSERT INTO users (email, display_name, handle, auth_revision)
          VALUES (${email}, 'Someone', ${handle}, 'r1')`;

        yield* insert("ada@example.com", "ada_99");

        const taken = yield* insert("other@example.com", "ada_99").pipe(
          Effect.flip
        );

        const uppercase = yield* insert("upper@example.com", "Ada").pipe(
          Effect.flip
        );

        assert.strictEqual(taken._tag, "SqlError");
        assert.strictEqual(uppercase._tag, "SqlError");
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
