import { NodeServices } from "@effect/platform-node";
import { PgClient, PgMigrator } from "@effect/sql-pg";
import { Effect, Layer, Redacted, Schema } from "effect";
import type { SqlClient } from "effect/sql";
import type { MigrationError } from "effect/sql/Migrator";
import type { SqlError } from "effect/sql/SqlError";

import { DatabaseConfig } from "#/modules/database/lib/config.ts";
import type { DatabaseSettings } from "#/modules/database/lib/config.ts";
import { migrations } from "#/modules/database/lib/migrations.ts";
import { nameTransforms } from "#/modules/database/lib/names.ts";

const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);

/** The URL with its password masked, safe to log. */
const withoutPassword = (url: string): string => {
  const parsed = URL.parse(url);

  if (parsed === null || !POSTGRES_PROTOCOLS.has(parsed.protocol)) {
    return "a DATABASE_URL that is not a postgres URL";
  }

  if (parsed.password !== "") {
    parsed.password = "***";
  }

  if (parsed.searchParams.has("password")) {
    parsed.searchParams.set("password", "***");
  }

  return parsed.href;
};

// oxlint-disable-next-line unicorn/throw-new-error -- a class factory, not a throw
export class DatabaseUnreachable extends Schema.TaggedError<
  DatabaseUnreachable,
  { readonly brand: unique symbol }
>()("DatabaseUnreachable", { cause: Schema.Defect(), url: Schema.String }) {
  override get message(): string {
    return `Cannot connect to Postgres at ${this.url}`;
  }
}

const refusesConnection = (error: SqlError): boolean =>
  error.reason._tag === "ConnectionError" ||
  error.reason._tag === "AuthenticationError";

const postgresAt = ({
  url,
  maxConnections,
}: DatabaseSettings): Layer.Layer<
  PgClient.PgClient | SqlClient.SqlClient,
  SqlError
> => PgClient.layer({ ...nameTransforms, maxConnections, url });

const Migrations = PgMigrator.layer({ loader: migrations });

/** A Postgres client on `config`, built once the pending migrations ran. */
const databaseAt = (
  config: DatabaseSettings
): Layer.Layer<
  PgClient.PgClient | SqlClient.SqlClient,
  MigrationError | SqlError | DatabaseUnreachable
> =>
  Migrations.pipe(
    Layer.provideMerge(postgresAt(config)),
    Layer.catchTag("SqlError", (cause) =>
      Layer.effectContext<
        PgClient.PgClient | SqlClient.SqlClient,
        DatabaseUnreachable | SqlError,
        never
      >(
        refusesConnection(cause)
          ? Effect.fail(
              new DatabaseUnreachable({
                cause,
                url: withoutPassword(Redacted.value(config.url)),
              })
            )
          : Effect.fail(cause)
      )
    ),
    Layer.provide(NodeServices.layer)
  );

/** The database of DATABASE_URL, migrated. */
export const Database = Layer.unwrap(
  DatabaseConfig.pipe(Effect.map(databaseAt))
);
