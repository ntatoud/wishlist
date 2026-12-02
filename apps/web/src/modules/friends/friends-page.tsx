import { Link } from "@tanstack/react-router";
import { CircleDashedIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import { buttonVariants } from "@wishlist/ui/button";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { FriendsList } from "#/modules/friends/friends-list.tsx";
import { InviteShare } from "#/modules/friends/invite-share.tsx";

/**
 * The User's Friends, with a link to their Circles and Share for their
 * Invite link beside the title.
 */
export const FriendsPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader
      action={
        <>
          <Link
            className={buttonVariants({ size: "sm", variant: "outline" })}
            to="/friends/circles"
          >
            <CircleDashedIcon aria-hidden />
            {m.circles_title()}
          </Link>
          <InviteShare />
        </>
      }
      title={m.friends_title()}
    />
    <FriendsList />
  </div>
);
