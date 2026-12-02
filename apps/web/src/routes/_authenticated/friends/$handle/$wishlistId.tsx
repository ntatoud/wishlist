import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { FriendWishlistPage } from "#/modules/friends/friend-wishlist-page.tsx";

export const Route = createFileRoute(
  "/_authenticated/friends/$handle/$wishlistId"
)({
  component: FriendWishlistPage,
  head: () => ({ meta: [{ title: pageTitle(m.friends_title()) }] }),
});
