import { cn } from "cn";

import { m } from "@zenvie/i18n/messages";

import { unreadBadgeText } from "#/modules/notifications/unread-count.ts";

/**
 * The count of unread Notifications on the bell or the tab's icon, `9+` above
 * 9, nothing for none. A screen reader reads the full count after the link's
 * name.
 */
export const UnreadBadge = ({
  count,
  className,
}: {
  readonly count: number;
  readonly className?: string;
}) => {
  const text = unreadBadgeText(count);

  if (text === null) {
    return null;
  }

  return (
    <span
      className={cn(
        "bg-destructive text-primary-foreground ring-background pointer-events-none absolute flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-xs leading-none font-semibold tabular-nums ring-2",
        className
      )}
    >
      <span aria-hidden>{text}</span>
      <span className="sr-only">{m.notifications_unread_count({ count })}</span>
    </span>
  );
};
