import { Schema } from "effect";

import { OwnedWish } from "#/wishlists/wish.ts";

/** Why the Owner archived a Wish. */
export const ArchiveReason = Schema.Literals([
  "Received",
  "AlreadyHave",
  "NoLongerWanted",
]);

/** What the Owner sends to archive a Wish: exactly one reason. */
export const ArchiveWish = Schema.Struct({ reason: ArchiveReason });

/**
 * An archived Wish as its Owner sees it in History: an `OwnedWish` with the
 * reason and the time it was archived. Like `OwnedWish`, no Reservation field:
 * archiving a reserved Wish looks the same as archiving any other.
 */
export class ArchivedWish extends Schema.Class<
  ArchivedWish,
  { readonly brand: unique symbol }
>("ArchivedWish")({
  ...OwnedWish.fields,
  archiveReason: ArchiveReason,
  archivedAt: Schema.DateTimeUtcFromDate,
}) {}
