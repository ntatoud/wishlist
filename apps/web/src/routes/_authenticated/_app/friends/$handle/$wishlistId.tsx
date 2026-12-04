import { createFileRoute } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { FriendWishlistPage } from "#/modules/friends/friend-wishlist-page.tsx";

const FriendWishlistRoute = () => {
  const { handle, wishlistId } = Route.useParams();

  return <FriendWishlistPage handle={handle} wishlistId={wishlistId} />;
};

export const Route = createFileRoute(
  "/_authenticated/_app/friends/$handle/$wishlistId"
)({
  component: FriendWishlistRoute,
  head: () => ({ meta: [{ title: pageTitle(m.friends_title()) }] }),
});
