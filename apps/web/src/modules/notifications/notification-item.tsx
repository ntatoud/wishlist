import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { DateTime } from "effect";
import { XIcon } from "lucide-react";
import type { CSSProperties } from "react";

import type { NewFriendNotification } from "@zenvie/contracts/notifications/notification";
import { formatDate } from "@zenvie/i18n/format";
import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";

import { UserMark } from "#/modules/app/user-mark.tsx";
import { useSwipeAway } from "#/modules/notifications/use-swipe-away.ts";

/**
 * One Notification, worded in the reader's Language: tapping it marks it read
 * and opens its subject; × or a swipe to the left deletes it. An unread one
 * carries a dot.
 */
export const NotificationItem = ({
  notification,
  onOpen,
  onDelete,
}: {
  readonly notification: typeof NewFriendNotification.Type;
  readonly onOpen: () => void;
  /** Answers whether it was deleted. */
  readonly onDelete: () => Promise<boolean>;
}) => {
  const { friend, read, updatedAt } = notification;
  const swipe = useSwipeAway(onDelete);

  // Custom properties, the one inline style the lint allows.
  const offset: CSSProperties & Record<"--swipe-x", string> = {
    "--swipe-x": `${swipe.offset}px`,
  };

  return (
    <li
      className="swipe-offset has-[a:hover]:bg-muted/60 has-[a:active]:bg-muted flex touch-pan-y items-center gap-1 pr-2 transition-colors"
      style={offset}
      {...swipe.handlers}
    >
      <Link
        className="focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-inset"
        onClick={onOpen}
        params={{ handle: friend.handle }}
        to="/friends/$handle"
      >
        <UserMark pictureHash={friend.pictureHash} userId={friend.id} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={cn("text-sm text-pretty", read ? null : "font-medium")}
          >
            {m.notifications_new_friend({ handle: friend.handle })}
          </span>
          <time
            className="text-muted-foreground text-xs"
            dateTime={DateTime.formatIso(updatedAt)}
          >
            {formatDate(DateTime.toDate(updatedAt))}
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
        onClick={() => {
          void onDelete();
        }}
        size="icon"
        variant="ghost"
      >
        <XIcon aria-hidden />
      </Button>
    </li>
  );
};
