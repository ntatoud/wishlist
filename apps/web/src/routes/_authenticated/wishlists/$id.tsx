import { createFileRoute } from "@tanstack/react-router";

import { WishlistPage } from "#/modules/wishlists/wishlist-page.tsx";
import { wishlistsRouteOptions } from "#/modules/wishlists/wishlists-route-options.ts";

export const Route = createFileRoute("/_authenticated/wishlists/$id")({
  component: WishlistPage,
  ...wishlistsRouteOptions,
});
