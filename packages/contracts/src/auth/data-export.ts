import { DateTime, Schema } from "effect";

import { Role } from "#/auth/permissions.ts";
import { CurrentPassword } from "#/auth/sign-in.ts";

/** What a User sends to export their data: their password, typed again. */
export const DataExportInput = Schema.Struct({ password: CurrentPassword });

/**
 * The version of the Data export's format. A section added later keeps it;
 * a field renamed or removed raises it, so a reader knows what it holds.
 */
export const DATA_EXPORT_VERSION = 1;

/** The User's details, as the app keeps them. */
export const ExportedUser = Schema.Struct({
  displayName: Schema.String,
  email: Schema.String,
  handle: Schema.String,
  id: Schema.String,
  role: Schema.NullOr(Role),
  signedUpAt: Schema.DateTimeUtcFromDate,
});

/**
 * One of the User's Sessions, as the app keeps it: no device or IP is stored,
 * and its credential never leaves the server.
 */
export const ExportedSession = Schema.Struct({
  expiresAt: Schema.DateTimeUtcFromDate,
  id: Schema.String,
  lastsUntil: Schema.DateTimeUtcFromDate,
  signedInAt: Schema.DateTimeUtcFromDate,
});

/**
 * A Data export: what the app keeps about the User, as JSON a person and
 * another app read. `format` and `version` tell a reader what the file is;
 * later sections join beside `user` and `sessions`.
 */
export const DataExport = Schema.Struct({
  exportedAt: Schema.DateTimeUtcFromDate,
  format: Schema.Literal("zenvie-data-export"),
  sessions: Schema.Array(ExportedSession),
  user: ExportedUser,
  version: Schema.Literal(DATA_EXPORT_VERSION),
});

/** The file a Data export downloads as: `zenvie-export-<handle>-<YYYY-MM-DD>.json`. */
export const dataExportFileName = (
  dataExport: Pick<typeof DataExport.Type, "exportedAt" | "user">
) =>
  `zenvie-export-${dataExport.user.handle}-${DateTime.formatIsoDateUtc(dataExport.exportedAt)}.json`;
