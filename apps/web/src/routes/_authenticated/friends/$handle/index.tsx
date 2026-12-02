import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { prefetchInBrowser } from "#/lib/prefetch-in-browser.ts";
import { pageTitle } from "#/modules/app/page-title.ts";
import { friendWishlistsQuery } from "#/modules/friends/friend-wishes.ts";
import { FriendWishlistsPage } from "#/modules/friends/friend-wishlists-page.tsx";

export const Route = createFileRoute("/_authenticated/friends/$handle/")({
  component: FriendWishlistsPage,
  loader: ({ context, params: { handle } }) => {
    prefetchInBrowser(context.queryClient, friendWishlistsQuery(handle));
  },
  head: () => ({ meta: [{ title: pageTitle(m.friends_title()) }] }),
});
