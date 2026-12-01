import { Schema } from "effect";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import type {
  FriendWish,
  FriendWishlist,
} from "@wishlist/contracts/wishlists/friend-wishlist";
import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";

/** The Wishes of a Friend's Wishlist, split by Reservation, each in its order. */
export const splitByReservation = (wishes: readonly FriendWish[]) => ({
  available: wishes.filter(({ reservation }) => reservation === null),
  reserved: wishes.filter(({ reservation }) => reservation !== null),
});

const isFriendNotFound = Schema.is(FriendNotFound);

const MAX_RETRIES = 3;

/** The query of a Friend's Wishlist by their Handle, for the page and its title alike. */
export const friendWishlistQuery = (handle: string) =>
  api.wishlists.friendWishlist.queryOptions({
    input: { params: { handle } },
    // A 404 stays a 404: only a failed request is worth another try.
    retry: (failures, error) =>
      !isFriendNotFound(error) && failures < MAX_RETRIES,
  });

/**
 * The heading of a Friend's Wishlist: its name, under it whose it is. With no
 * Wishlist, whose it would be, under it their Handle.
 */
export const friendWishlistHeading = ({
  owner,
  wishlist,
}: typeof FriendWishlist.Type) =>
  wishlist === null
    ? {
        subtitle: m.common_handle({ handle: owner.handle }),
        title: m.friends_wishlist_title({ name: owner.displayName }),
      }
    : {
        subtitle: m.friends_wishlist_subtitle({
          handle: owner.handle,
          name: owner.displayName,
        }),
        title: wishlist.name,
      };
