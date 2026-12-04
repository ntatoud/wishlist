import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@zenvie/contracts/api";
import { CurrentUser } from "@zenvie/contracts/auth/current-user";

import { Notifications } from "#/modules/notifications/lib/service.ts";

export const NotificationsHandlers = HttpApiBuilder.group(
  Api,
  "notifications",
  Effect.fn(function* NotificationsHandlers(handlers) {
    const notifications = yield* Notifications;

    return handlers.handleAll({
      list: () => CurrentUser.use(({ id }) => notifications.list(id)),
      markAllRead: () =>
        CurrentUser.use(({ id }) => notifications.markAllRead(id)),
      markRead: ({ params }) =>
        CurrentUser.use(({ id }) => notifications.markRead(id, params.id)),
      remove: ({ params }) =>
        CurrentUser.use(({ id }) => notifications.remove(id, params.id)),
      removeRead: () =>
        CurrentUser.use(({ id }) => notifications.removeRead(id)),
      unreadCount: () =>
        CurrentUser.use(({ id }) => notifications.unreadCount(id)),
    });
  })
);
