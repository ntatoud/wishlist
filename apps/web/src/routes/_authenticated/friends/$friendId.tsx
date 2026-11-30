import { createFileRoute } from "@tanstack/react-router";

import { FriendWishlistPage } from "#/modules/friends/friend-wishlist-page.tsx";

export const Route = createFileRoute("/_authenticated/friends/$friendId")({
  component: FriendWishlistPage,
});
