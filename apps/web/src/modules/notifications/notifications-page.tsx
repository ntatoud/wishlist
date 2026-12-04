import { useQuery } from "@tanstack/react-query";
import { BellIcon, CheckCheckIcon, Trash2Icon } from "lucide-react";

import type { Notification } from "@zenvie/contracts/notifications/notification";
import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";
import { ListCard } from "@zenvie/ui/list-card";
import { Skeleton } from "@zenvie/ui/skeleton";

import { api } from "#/lib/api.ts";
import { EmptyState } from "#/modules/app/empty-state.tsx";
import { ListSkeleton } from "#/modules/app/list-skeleton.tsx";
import { PageHeader } from "#/modules/app/page-header.tsx";
import { ListQueryStates } from "#/modules/app/query-states.tsx";
import type { QueryMessages } from "#/modules/app/query-states.tsx";
import { NotificationItem } from "#/modules/notifications/notification-item.tsx";
import { useNotificationActions } from "#/modules/notifications/use-notification-actions.ts";

const MESSAGES = {
  loadFailed: m.notifications_load_failed,
  loading: m.notifications_loading,
  refreshFailed: m.notifications_refresh_failed,
} satisfies QueryMessages;

const listOptions = api.notifications.list.queryOptions();

const NoNotifications = () => (
  <EmptyState
    className="border"
    description={m.notifications_empty_description()}
    icon={<BellIcon aria-hidden />}
    title={m.notifications_empty_title()}
  />
);

const NotificationList = ({
  notifications,
}: {
  readonly notifications: readonly (typeof Notification.Type)[];
}) => {
  const { markRead, remove } = useNotificationActions();

  return (
    <ListCard>
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onDelete={async () =>
            await remove
              .mutateAsync({ params: { id: notification.id } })
              .then(() => true)
              // The mutation's own `onError` tells the User.
              .catch(() => false)
          }
          onOpen={() => {
            if (!notification.read) {
              markRead.mutate({ params: { id: notification.id } });
            }
          }}
        />
      ))}
    </ListCard>
  );
};

/**
 * Mark all read, and Delete all read: each greyed out with nothing to do. On a
 * phone, icons alone leave the title its width; a screen reader reads the
 * labels.
 */
const Actions = () => {
  const { data = [] } = useQuery(listOptions);
  const { markAllRead, removeRead } = useNotificationActions();

  return (
    <>
      <Button
        disabled={data.every(({ read }) => read)}
        onClick={() => {
          markAllRead.mutate({});
        }}
        size="sm"
        variant="outline"
      >
        <CheckCheckIcon aria-hidden />
        <span className="max-sm:sr-only">
          {m.notifications_mark_all_read()}
        </span>
      </Button>
      <Button
        disabled={!data.some(({ read }) => read)}
        onClick={() => {
          removeRead.mutate({});
        }}
        size="sm"
        variant="outline"
      >
        <Trash2Icon aria-hidden />
        <span className="max-sm:sr-only">
          {m.notifications_delete_all_read()}
        </span>
      </Button>
    </>
  );
};

const SKELETON_ROWS = [0, 1, 2] as const;

const NotificationsSkeleton = () => (
  <ListSkeleton
    rowClassName="flex h-16 items-center gap-3 px-3"
    rows={SKELETON_ROWS}
  >
    <Skeleton className="size-8 rounded-full" />
    <Skeleton className="h-4 w-2/3" />
  </ListSkeleton>
);

/** The User's Notifications, newest first. */
export const NotificationsPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader action={<Actions />} title={m.notifications_title()} />
    <ListQueryStates
      empty={<NoNotifications />}
      messages={MESSAGES}
      options={listOptions}
      skeleton={<NotificationsSkeleton />}
    >
      {(notifications) => <NotificationList notifications={notifications} />}
    </ListQueryStates>
  </div>
);
