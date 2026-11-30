import { ArchiveReason } from "@wishlist/contracts/wishlists/archived-wish";
import { m } from "@wishlist/i18n/messages";

type Reason = typeof ArchiveReason.Type;

/** The reasons to archive a Wish, in the order the contract lists them and the archive dialog offers them. */
export const ARCHIVE_REASONS: readonly Reason[] = ArchiveReason.literals;

// One entry per reason, both of its words: a new reason fails the type check here until it has them.
const words: Readonly<
  Record<
    Reason,
    { readonly choice: () => string; readonly because: () => string }
  >
> = {
  AlreadyHave: {
    because: m.wishes_history_already_have,
    choice: m.wishes_archive_already_have,
  },
  NoLongerWanted: {
    because: m.wishes_history_no_longer_wanted,
    choice: m.wishes_archive_no_longer_wanted,
  },
  Received: {
    because: m.wishes_history_received,
    choice: m.wishes_archive_received,
  },
};

/** What the Owner picks in the archive dialog: "I received it". Call at render time. */
export const archiveChoice = (reason: Reason): string => words[reason].choice();

/** How History names the reason: "Received". Call at render time. */
export const archivedBecause = (reason: Reason): string =>
  words[reason].because();
