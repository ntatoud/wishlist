import { createFileRoute } from "@tanstack/react-router";

import { getInvite } from "#/modules/invite/get-invite.ts";
import { assertInviteOpens } from "#/modules/invite/guard.ts";
import { InviteNotFoundPage } from "#/modules/invite/invite-not-found-page.tsx";
import { InvitePage } from "#/modules/invite/invite-page.tsx";

const NOT_INDEXED = { content: "noindex, nofollow", name: "robots" };

/** An Invite link, reached signed in or out (`assertInviteOpens`). */
export const Route = createFileRoute("/invite/$token")({
  loader: async ({ context: { currentUser }, params: { token } }) => {
    const invite = await getInvite({ data: token });

    assertInviteOpens(invite, currentUser);

    return invite;
  },
  head: ({ loaderData }) => {
    const title =
      loaderData === undefined
        ? "This link no longer works · Wishlist"
        : `${loaderData.inviter.displayName} invites you to be Friends on Wishlist`;

    return {
      meta: [{ title }, { content: title, property: "og:title" }, NOT_INDEXED],
    };
  },
  component: InvitePage,
  notFoundComponent: InviteNotFoundPage,
});
