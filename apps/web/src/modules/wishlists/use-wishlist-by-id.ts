import { useQuery } from "@tanstack/react-query";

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
 */
export const useWishlistById = (id: string) =>
  useQuery({
    ...api.wishlists.list.queryOptions(),
    select: (wishlists) => findWishlist(wishlists, id),
  });
