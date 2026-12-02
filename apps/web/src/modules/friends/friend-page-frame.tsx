import type { Option } from "effect";
import type { ReactNode } from "react";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { FriendMenu } from "#/modules/friends/friend-menu.tsx";
import type { RemovedFriend } from "#/modules/friends/remove-friend-dialog.tsx";

/**
 * A Friend's page once loaded: a failed refresh, then its header, under a link
 * back up if any, with the menu to remove the Friend, then `children`.
 */
export const FriendPageFrame = ({
  back,
  children,
  description,
  friend,
  onRemoved,
  refreshError,
  refreshFailed,
  title,
}: {
  /** A link to the page above this one. */
  readonly back?: ReactNode;
  readonly children: ReactNode;
  readonly description: string;
  readonly friend: RemovedFriend;
  readonly onRemoved: () => Promise<void>;
  readonly refreshError: Option.Option<unknown>;
  /** What the alert says when a refresh fails. */
  readonly refreshFailed: string;
  readonly title: string;
}) => (
  <div className="flex flex-col gap-6">
    <RefreshFailedAlert error={refreshError} message={refreshFailed} />
    {/* The link back sits right above the title, part of the same heading. */}
    <div className="flex flex-col gap-2">
      {back}
      <PageHeader
        action={<FriendMenu edge friend={friend} onRemoved={onRemoved} />}
        description={description}
        title={title}
      />
    </div>
    {children}
  </div>
);
