import { createFileRoute } from "@tanstack/react-router";

import { MyWishlistPage } from "#/modules/wishlists/my-wishlist-page.tsx";

export const Route = createFileRoute("/_authenticated/")({
  component: MyWishlistPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
});
