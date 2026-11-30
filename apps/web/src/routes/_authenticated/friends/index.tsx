import { createFileRoute } from "@tanstack/react-router";

import { FriendsPage } from "#/modules/friends/friends-page.tsx";

export const Route = createFileRoute("/_authenticated/friends/")({
  component: FriendsPage,
});
