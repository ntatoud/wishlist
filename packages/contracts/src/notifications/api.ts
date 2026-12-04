import { Schema } from "effect";
import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import { HTTP_NOT_FOUND } from "#/http-status.ts";
import {
  Notification,
  NotificationNotFound,
  UnreadCount,
} from "#/notifications/notification.ts";

const IdParams = { id: Schema.String.check(Schema.isUUID()) };

export class NotificationsApi extends HttpApiGroup.make("notifications")
  .add(
    HttpApiEndpoint.get("list", "/notifications", {
      success: Schema.Array(Notification),
    })
      .annotate(RequiredPermission, "notifications:read")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The signed-in User's Notifications, newest first. It first deletes theirs over 90 days old and those whose subject they can no longer see, such as a Friend no longer a Friend.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("unreadCount", "/notifications/unread-count", {
      success: UnreadCount,
    })
      .annotate(RequiredPermission, "notifications:read")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "How many unread Notifications the list would show: the same filter, nothing deleted.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("markAllRead", "/notifications/read-all")
      .annotate(RequiredPermission, "notifications:update")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description: "Marks every unread Notification of the User read.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("removeRead", "/notifications/read")
      .annotate(RequiredPermission, "notifications:delete")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Deletes every read Notification of the User, for good. Unread ones stay.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("markRead", "/notifications/:id/read", {
      error: NotificationNotFound.pipe(HttpApiSchema.status(HTTP_NOT_FOUND)),
      params: IdParams,
    })
      .annotate(RequiredPermission, "notifications:update")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Marks one Notification read; already read is no error. 404 when the User has none with that id.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("remove", "/notifications/:id", {
      error: NotificationNotFound.pipe(HttpApiSchema.status(HTTP_NOT_FOUND)),
      params: IdParams,
    })
      .annotate(RequiredPermission, "notifications:delete")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Deletes one Notification, read or not, for good. 404 when the User has none with that id.",
        })
      )
  )
  .annotateMerge(
    OpenApi.annotations({
      description:
        "In-app Notifications: what the app leaves a User about another User's action. Each is a kind and what it is about, never text. Without a Session, every endpoint answers 401.",
    })
  ) {}
