import { Layer } from "effect";

import { FriendWishlists } from "#/modules/wishlists/lib/friend-wishlists.ts";
import { WishlistsHandlers } from "#/modules/wishlists/lib/handlers.ts";
import { Reservations } from "#/modules/wishlists/lib/reservations.ts";
import { SecretWishes } from "#/modules/wishlists/lib/secret-wishes.ts";
import { Wishlists } from "#/modules/wishlists/lib/service.ts";
import { Wishes } from "#/modules/wishlists/lib/wishes.ts";

/**
 * The wishlists endpoints of the `Api`: a User's own Wishlist and its Wishes,
 * a Friend's Wishlists, the caller's Reservations of a Friend's Wishes, and
 * the Secret Wishes they add to a Friend's Wishlists.
 * Requires the database and `AuthenticatedLive`. Nothing outside this module
 * imports its `lib/`.
 */
export const WishlistsModule = WishlistsHandlers.pipe(
  Layer.provide([
    Wishlists.layer,
    Wishes.layer,
    FriendWishlists.layer,
    Reservations.layer,
    SecretWishes.layer,
  ])
);

export { eventDateColumn } from "#/modules/wishlists/lib/queries.ts";
