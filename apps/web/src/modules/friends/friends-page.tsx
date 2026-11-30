import { m } from "@wishlist/i18n/messages";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { FriendsList } from "#/modules/friends/friends-list.tsx";
import { InviteCard } from "#/modules/friends/invite-card.tsx";

/** The User's Invite link first, then their Friends. */
export const FriendsPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader title={m.friends_title()} />
    <InviteCard />
    <FriendsList />
  </div>
);
