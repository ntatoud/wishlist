import { notFound, redirect } from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";

import type { InviteView } from "#/modules/invite/get-invite.ts";

/**
 * The `loader` rule of `/invite/$token`: a dead or unknown token answers the
 * 404 page; the User's own link goes to Friends; a Friend's, to their
 * Wishlist. Any other invite opens.
 */
export const assertInviteOpens: (
  invite: InviteView | null,
  currentUser: typeof User.Type | null
) => asserts invite is InviteView = (invite, currentUser) => {
  if (invite === null) {
    notFound({ throw: true });
  } else if (currentUser?.id === invite.inviter.id) {
    redirect({ throw: true, to: "/friends" });
  } else if (invite.alreadyFriends) {
    redirect({
      params: { friendId: invite.inviter.id },
      throw: true,
      to: "/friends/$friendId",
    });
  }
};
