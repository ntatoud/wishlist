import { queryOptions } from "@tanstack/react-query";

import type { ListedWishlist } from "@wishlist/contracts/wishlists/listed-wishlist";
import { Wishlist } from "@wishlist/contracts/wishlists/wishlist";

import { api } from "#/lib/api.ts";

/** The Wishlist of `id` among `wishlists`, as the Owner's page reads it. */
const findWishlist = (
  wishlists: readonly ListedWishlist[],
  id: string
): Wishlist | null => {
  const found = wishlists.find((each) => each.id === id);

  return found === undefined
    ? null
    : new Wishlist({
        audience: found.audience,
        createdAt: found.createdAt,
        currency: found.currency,
        eventDate: found.eventDate,
        id: found.id,
        name: found.name,
      });
};

/**
 * One Wishlist of the User's, found by `id` among their live ones: `null` for
 * an id none of them has, a malformed one included.
 *
 * It selects from the list of my Wishlists rather than calling an endpoint of
 * its own. The list is the one cache entry that creating, renaming, changing
 * the currency of and deleting a Wishlist already keep current, so this page
 * never shows a Wishlist the list no longer has, a deleted one included; a
 * second entry would need the same care after each of them. A User has at
 * most 20 Wishlists, so reading them all stays cheap. A dedicated endpoint is
 * worth it once the page needs what the list does not carry.
 */
export const wishlistByIdQueryOptions = (id: string) =>
  queryOptions({
    ...api.wishlists.list.queryOptions(),
    select: (wishlists) => findWishlist(wishlists, id),
  });
