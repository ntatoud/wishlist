import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { MyWishlistPage } from "#/modules/wishlists/my-wishlist-page.tsx";

export const Route = createFileRoute("/_authenticated/")({
  component: MyWishlistPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: pageTitle(m.wishlists_page_title()) }] }),
});
