import { createFileRoute } from "@tanstack/react-router";

import { MyWishlistStub } from "#/modules/prototype-layout/stub-pages.tsx";

// PROTOTYPE: the placeholders page is swapped for a stub My Wishlist.
export const Route = createFileRoute("/_authenticated/")({
  component: MyWishlistStub,
});
