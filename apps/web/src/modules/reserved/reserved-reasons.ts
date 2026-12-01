import type {
  ReservedGroup,
  ReservedWish,
} from "@wishlist/contracts/wishlists/reserved";
import { m } from "@wishlist/i18n/messages";

type Owner = (typeof ReservedGroup.Type)["owner"];

type Reason = Extract<
  (typeof ReservedWish.Type)["state"],
  { readonly _tag: "Archived" }
>["reason"];

// One entry per reason: a new reason fails the type check here until it has its words.
const archived: Readonly<
  Record<Reason, (inputs: { readonly name: string }) => string>
> = {
  AlreadyHave: m.reserved_archived_already_have,
  NoLongerWanted: m.reserved_archived_no_longer_wanted,
  Received: m.reserved_archived_received,
};

/**
 * Why a Reservation is no longer active, as its author reads it: "Alice has
 * received it", "A kite, removed by Alice". `null` while it is active. Call
 * at render time.
 */
export const whyNotActive = (
  { state, title, wishlistName }: typeof ReservedWish.Type,
  { displayName: name }: Owner
): string | null => {
  switch (state._tag) {
    case "Active": {
      return null;
    }

    case "Archived": {
      return archived[state.reason]({ name });
    }

    case "WishDeleted": {
      return m.reserved_wish_deleted({ name, title });
    }

    case "WishlistDeleted": {
      return m.reserved_wishlist_deleted({
        name,
        wishlist: wishlistName,
      });
    }

    default: {
      return state satisfies never;
    }
  }
};
