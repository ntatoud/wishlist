import { Layer } from "effect";

import { WishlistsHandlers } from "#/modules/wishlists/lib/handlers.ts";
import { Wishlists } from "#/modules/wishlists/lib/service.ts";

/**
 * The wishlists endpoints of the `Api`: a User's own Wishlist. Requires the
 * database and `AuthenticatedLive`. Nothing outside this module imports its
 * `lib/`.
 */
export const WishlistsModule = WishlistsHandlers.pipe(
  Layer.provide(Wishlists.layer)
);
