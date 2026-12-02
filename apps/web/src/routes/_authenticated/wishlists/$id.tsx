import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { prefetchInBrowser } from "#/lib/prefetch-in-browser.ts";
import { pageTitle } from "#/modules/app/page-title.ts";
import { WishlistPage } from "#/modules/wishlists/wishlist-page.tsx";

export const Route = createFileRoute("/_authenticated/wishlists/$id")({
  component: WishlistPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  loader: ({ context }) => {
    prefetchInBrowser(context.queryClient, api.wishlists.list.queryOptions());
  },
  head: () => ({ meta: [{ title: pageTitle(m.wishlists_page_title()) }] }),
});
