import { createFileRoute } from "@tanstack/react-router";

import { MyWishlistPage } from "#/modules/prototype-pages/my-wishlist-page.tsx";

// PROTOTYPE
export const Route = createFileRoute("/_authenticated/")({ component: MyWishlistPage, ssr: false });
