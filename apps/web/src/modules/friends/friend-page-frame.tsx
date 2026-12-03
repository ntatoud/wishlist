import type { Option } from "effect";
import type { ReactNode } from "react";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { FriendMenu } from "#/modules/friends/friend-menu.tsx";
import type { NamedFriend } from "#/modules/friends/named-friend.ts";

/**
 * A Friend's page once loaded: a failed refresh, then its header, with a way
 * back on its left and the menu to remove the Friend on its right, then
 * `children`. A `mark` goes before the title.
 */
export const FriendPageFrame = ({
  back,
  children,
  description,
  friend,
  mark,
  onRemoved,
  refreshError,
  refreshFailed,
  title,
}: {
  /** A `BackButton` left of the title. */
  readonly back: ReactNode;
  readonly children: ReactNode;
  readonly description: string;
  readonly friend: NamedFriend;
  readonly mark?: ReactNode;
  readonly onRemoved: () => Promise<void>;
  readonly refreshError: Option.Option<unknown>;
  /** What the alert says when a refresh fails. */
  readonly refreshFailed: string;
  readonly title: string;
}) => (
  <div className="flex flex-col gap-6">
    <RefreshFailedAlert error={refreshError} message={refreshFailed} />
    <PageHeader
      action={<FriendMenu edge friend={friend} onRemoved={onRemoved} />}
      back={back}
      description={description}
      mark={mark}
      title={title}
    />
    {children}
  </div>
);
