import type { Option } from "effect";
import type { ReactNode } from "react";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { FriendMenu } from "#/modules/friends/friend-menu.tsx";
import type { RemovedFriend } from "#/modules/friends/remove-friend-dialog.tsx";

/**
 * A Friend's page once loaded: a failed refresh, then its header, with a link
 * back up on its left if any and the menu to remove the Friend on its right,
 * then `children`.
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
  /** A link to the page above this one, an icon left of the title. */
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
    {/* The link back sits left of the title, centred on its first line. */}
    <div className="flex items-start gap-1">
      {back === undefined ? null : (
        <div className="flex h-9 shrink-0 items-center">{back}</div>
      )}
      <div className="min-w-0 flex-1">
        <PageHeader
          action={<FriendMenu edge friend={friend} onRemoved={onRemoved} />}
          description={description}
          title={title}
        />
      </div>
    </div>
    {children}
  </div>
);
