import { Layer } from "effect";

import { FriendWishlists } from "#/modules/wishlists/lib/friend-wishlists.ts";
import { WishlistsHandlers } from "#/modules/wishlists/lib/handlers.ts";
import { Reservations } from "#/modules/wishlists/lib/reservations.ts";
import { Wishlists } from "#/modules/wishlists/lib/service.ts";
import { Wishes } from "#/modules/wishlists/lib/wishes.ts";

/**
 * The wishlists endpoints of the `Api`: a User's own Wishlist and its Wishes,
 * a Friend's Wishlists, and the caller's Reservations of a Friend's Wishes.
 * Requires the database and `AuthenticatedLive`. Nothing outside this module
 * imports its `lib/`.
 */
export const WishlistsModule = WishlistsHandlers.pipe(
  Layer.provide([
    Wishlists.layer,
    Wishes.layer,
    FriendWishlists.layer,
    Reservations.layer,
  ])
);
