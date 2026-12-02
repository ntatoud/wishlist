import type { QueryClient } from "@tanstack/react-query";

import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { prefetchInBrowser } from "#/lib/prefetch-in-browser.ts";
import { pageTitle } from "#/modules/app/page-title.ts";

/**
 * The route options `/` and `/wishlists/<id>` share: both read the list of my
 * Wishlists, started without awaiting it (ADR 0009).
 */
// Keys sorted, as an object literal outside a route: the type is fixed here,
// so the order the router reads them in does not change what it infers.
export const wishlistsRouteOptions = {
  head: () => ({ meta: [{ title: pageTitle(m.wishlists_page_title()) }] }),
  loader: ({
    context,
  }: {
    readonly context: { readonly queryClient: QueryClient };
  }) => {
    prefetchInBrowser(context.queryClient, api.wishlists.list.queryOptions());
  },
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
} as const;
