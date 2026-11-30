import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { FriendsPage } from "#/modules/friends/friends-page.tsx";

export const Route = createFileRoute("/_authenticated/friends/")({
  component: FriendsPage,
  head: () => ({ meta: [{ title: pageTitle(m.friends_title()) }] }),
});
