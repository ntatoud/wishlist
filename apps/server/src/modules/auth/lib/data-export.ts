import { DateTime, Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import {
  DATA_EXPORT_VERSION,
  DataExport,
} from "@wishlist/contracts/auth/data-export";
import { Role } from "@wishlist/contracts/auth/permissions";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const ExportedUserRow = Schema.Struct({
  displayName: Schema.String,
  email: Schema.String,
  handle: Schema.String,
  id: Schema.String,
  role: Schema.NullOr(Role),
  signedUpAt: Schema.DateTimeUtcFromDate,
});

const ExportedSessionRow = Schema.Struct({
  expiresAt: Schema.DateTimeUtcFromDate,
  id: Schema.String,
  lastsUntil: Schema.DateTimeUtcFromDate,
  signedInAt: Schema.DateTimeUtcFromDate,
});

// yielded keeps a Session's dates as epoch milliseconds.
const fromMillis = (column: string) =>
  sql<Date>`to_timestamp(${sql.ref(column)} / 1000.0)`;

const stillLive = (column: string) =>
  sql<boolean>`${sql.ref(column)} > extract(epoch from now()) * 1000`;

/**
 * The queries of a Data export: what the app keeps about one User. A Session
 * past either expiry is no Session, though yielded has not swept its row yet.
 */
export const makeDataExportQueries = Effect.gen(
  function* makeDataExportQueries() {
    const execute = yield* executor;

    const user = SqlSchema.findOne({
      Request: Schema.String,
      Result: ExportedUserRow,
      execute: (id) =>
        execute(
          db
            .selectFrom("users")
            .select([
              "id",
              "email",
              "handle",
              "displayName",
              "role",
              "createdAt as signedUpAt",
            ])
            .where("id", "=", id)
        ),
    });

    const sessions = SqlSchema.findAll({
      Request: Schema.String,
      Result: ExportedSessionRow,
      execute: (id) =>
        execute(
          db
            .selectFrom("authSessions")
            .select([
              "sessionId as id",
              fromMillis("issuedAt").as("signedInAt"),
              fromMillis("expiresAt").as("expiresAt"),
              fromMillis("absoluteExpiresAt").as("lastsUntil"),
            ])
            .where("subjectId", "=", id)
            .where(stillLive("expiresAt"))
            .where(stillLive("absoluteExpiresAt"))
            .orderBy("issuedAt")
        ),
    });

    /** The Data export of the User `id`, made now. */
    const dataExportOf = Effect.fn("DataExport.of")(function* dataExportOf(
      id: string
    ) {
      const [exportedUser, exportedSessions, exportedAt] = yield* Effect.all([
        user(id),
        sessions(id),
        DateTime.now,
      ]).pipe(Effect.orDie);

      return DataExport.make({
        exportedAt,
        format: "zenvie-data-export",
        sessions: exportedSessions,
        user: exportedUser,
        version: DATA_EXPORT_VERSION,
      });
    });

    return { dataExportOf };
  }
);
