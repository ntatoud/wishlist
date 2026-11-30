import type { ArchiveReason } from "@wishlist/contracts/wishlists/archived-wish";
import { m } from "@wishlist/i18n/messages";

type Reason = typeof ArchiveReason.Type;

/** The reasons to archive a Wish, in the order the archive dialog offers them. */
export const ARCHIVE_REASONS: readonly Reason[] = [
  "Received",
  "AlreadyHave",
  "NoLongerWanted",
];

/** What the Owner picks in the archive dialog: "I received it". Call at render time. */
export const archiveChoice = (reason: Reason): string =>
  ({
    AlreadyHave: m.wishes_archive_already_have,
    NoLongerWanted: m.wishes_archive_no_longer_wanted,
    Received: m.wishes_archive_received,
  })[reason]();

/** How History names the reason: "Received". Call at render time. */
export const archivedBecause = (reason: Reason): string =>
  ({
    AlreadyHave: m.wishes_history_already_have,
    NoLongerWanted: m.wishes_history_no_longer_wanted,
    Received: m.wishes_history_received,
  })[reason]();
