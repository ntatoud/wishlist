import { createFileRoute } from "@tanstack/react-router";

import { WishlistPage } from "#/modules/wishlists/wishlist-page.tsx";
import { wishlistsRouteOptions } from "#/modules/wishlists/wishlists-route-options.ts";

const WishlistRoute = () => {
  const { id } = Route.useParams();

  return <WishlistPage id={id} />;
};

export const Route = createFileRoute("/_authenticated/_app/wishlists/$id")({
  component: WishlistRoute,
  ...wishlistsRouteOptions,
});
