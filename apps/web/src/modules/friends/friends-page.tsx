import { m } from "@wishlist/i18n/messages";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { FriendsList } from "#/modules/friends/friends-list.tsx";
import { InviteShare } from "#/modules/friends/invite-share.tsx";

/** The User's Friends, with Share for their Invite link beside the title. */
export const FriendsPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader action={<InviteShare />} title={m.friends_title()} />
    <FriendsList />
  </div>
);
