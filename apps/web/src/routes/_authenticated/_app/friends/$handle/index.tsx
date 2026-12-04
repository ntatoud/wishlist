import { createFileRoute } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { prefetchInBrowser } from "#/lib/prefetch-in-browser.ts";
import { pageTitle } from "#/modules/app/page-title.ts";
import { friendWishlistsQuery } from "#/modules/friends/friend-wishes.ts";
import { FriendWishlistsPage } from "#/modules/friends/friend-wishlists-page.tsx";

const FriendWishlistsRoute = () => {
  const { handle } = Route.useParams();

  return <FriendWishlistsPage handle={handle} />;
};

export const Route = createFileRoute("/_authenticated/_app/friends/$handle/")({
  component: FriendWishlistsRoute,
  loader: ({ context, params: { handle } }) => {
    prefetchInBrowser(context.queryClient, friendWishlistsQuery(handle));
  },
  head: () => ({ meta: [{ title: pageTitle(m.friends_title()) }] }),
});
