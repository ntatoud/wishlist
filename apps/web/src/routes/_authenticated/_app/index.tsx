import { createFileRoute } from "@tanstack/react-router";

import { MyWishlistsPage } from "#/modules/wishlists/my-wishlists-page.tsx";
import { wishlistsRouteOptions } from "#/modules/wishlists/wishlists-route-options.ts";

export const Route = createFileRoute("/_authenticated/_app/")({
  component: MyWishlistsPage,
  ...wishlistsRouteOptions,
});
