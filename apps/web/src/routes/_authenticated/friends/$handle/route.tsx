import { createFileRoute, redirect } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { FriendWishlistPage } from "#/modules/friends/friend-wishlist-page.tsx";

export const Route = createFileRoute("/_authenticated/friends/$handle")({
  // The User's own Handle opens their own Wishlist. Handles are stored
  // lowercase; the URL may not be.
  beforeLoad: ({ context: { currentUser }, params: { handle } }) => {
    if (handle.toLowerCase() === currentUser.handle) {
      redirect({ replace: true, throw: true, to: "/" });
    }
  },
  component: FriendWishlistPage,
  head: () => ({ meta: [{ title: pageTitle(m.friends_title()) }] }),
});
