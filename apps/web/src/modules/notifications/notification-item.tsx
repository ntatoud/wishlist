import { RiCloseLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { DateTime } from "effect";

import type { NewFriendNotification } from "@zenvie/contracts/notifications/notification";
import { formatTimeAgo } from "@zenvie/i18n/format";
import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";

import { UserMark } from "#/modules/app/user-mark.tsx";

/**
 * One Notification, worded in the reader's Language: tapping it marks it read
 * and opens its subject; × deletes it. An unread one
 * carries a dot; a read one steps back. Every row has the same height: its
 * text holds to one line.
 */
export const NotificationItem = ({
  notification,
  now,
  onOpen,
  onDelete,
}: {
  readonly notification: typeof NewFriendNotification.Type;
  /** What its time is counted back from. */
  readonly now: Date;
  readonly onOpen: () => void;
  readonly onDelete: () => void;
}) => {
  const { friend, read, updatedAt } = notification;

  return (
    <li
      className={cn(
        "has-[a:hover]:bg-muted/60 has-[a:active]:bg-muted flex h-16 items-center gap-1 pr-2 transition-colors",
        read ? null : "bg-primary/5"
      )}
    >
      <Link
        className="focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-inset"
        onClick={onOpen}
        params={{ handle: friend.handle }}
        to="/friends/$handle"
      >
        <span className={cn("shrink-0", read ? "opacity-60" : null)}>
          <UserMark pictureHash={friend.pictureHash} userId={friend.id} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={cn(
              "truncate text-sm",
              read ? "text-muted-foreground" : "font-medium"
            )}
          >
            {m.notifications_new_friend({ handle: friend.handle })}
          </span>
          <time
            className="text-muted-foreground text-xs"
            dateTime={DateTime.formatIso(updatedAt)}
          >
            {formatTimeAgo(DateTime.toDate(updatedAt), now)}
          </time>
        </span>
        {read ? null : (
          <span className="bg-primary size-2 shrink-0 rounded-full">
            <span className="sr-only">{m.notifications_unread()}</span>
          </span>
        )}
      </Link>
      <Button
        aria-label={m.notifications_delete()}
        onClick={onDelete}
        size="icon"
        variant="ghost"
      >
        <RiCloseLine aria-hidden />
      </Button>
    </li>
  );
};
