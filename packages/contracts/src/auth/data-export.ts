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
 * One of the User's Friends: of another User, the export holds only what
 * identifies them.
 */
export const ExportedFriend = Schema.Struct({
  displayName: Schema.String,
  friendsSince: Schema.DateTimeUtcFromDate,
  handle: Schema.String,
});

/**
 * A Reservation the User made, with the Wish it reserves as the User last
 * saw it, and whether its Owner archived or deleted it since. A Wish on a
 * deleted Wishlist counts as deleted.
 */
export const ExportedReservation = Schema.Struct({
  archived: Schema.Boolean,
  comment: Schema.NullOr(Schema.String),
  deleted: Schema.Boolean,
  ownerHandle: Schema.String,
  reservedAt: Schema.DateTimeUtcFromDate,
  wishTitle: Schema.String,
});

/**
 * A Secret Wish the User added to a Friend's Wishlist. `price` is in minor
 * units of `currency`, the Wishlist's. Who reserved it stays out: that is
 * another User's Reservation.
 */
export const ExportedSecretWish = Schema.Struct({
  currency: Schema.String,
  deleted: Schema.Boolean,
  note: Schema.NullOr(Schema.String),
  ownerHandle: Schema.String,
  price: Schema.NullOr(Schema.Number),
  title: Schema.String,
  url: Schema.NullOr(Schema.String),
});

/**
 * A Data export: what the app keeps about the User, as JSON a person and
 * another app read. `format` and `version` tell a reader what the file is;
 * later sections join beside the others. `inviteLink` is null while the User
 * has never had one.
 */
export const DataExport = Schema.Struct({
  exportedAt: Schema.DateTimeUtcFromDate,
  format: Schema.Literal("zenvie-data-export"),
  friends: Schema.Array(ExportedFriend),
  inviteLink: Schema.NullOr(Schema.String),
  reservations: Schema.Array(ExportedReservation),
  secretWishes: Schema.Array(ExportedSecretWish),
  sessions: Schema.Array(ExportedSession),
  user: ExportedUser,
  version: Schema.Literal(DATA_EXPORT_VERSION),
});

/** The file a Data export downloads as: `zenvie-export-<handle>-<YYYY-MM-DD>.json`. */
export const dataExportFileName = (
  dataExport: Pick<typeof DataExport.Type, "exportedAt" | "user">
) =>
  `zenvie-export-${dataExport.user.handle}-${DateTime.formatIsoDateUtc(dataExport.exportedAt)}.json`;
