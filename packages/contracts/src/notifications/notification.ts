import { Schema } from "effect";

import { Inviter } from "#/friends/friend.ts";

/** The kinds of Notification, which the server stores as they are. */
export const NotificationKind = Schema.Literals(["new-friend"]);

const notificationFields = {
  id: Schema.String,
  read: Schema.Boolean,
  /** When it was left, or last updated while unread. */
  updatedAt: Schema.DateTimeUtcFromDate,
};

/** The User is now Friends with `friend`: one of them accepted the other's Invite link. */
export const NewFriendNotification = Schema.Struct({
  ...notificationFields,
  friend: Inviter,
  kind: NotificationKind.pick(["new-friend"]),
});

// Plain structs, not classes: the web app words each kind in the reader's
// Language, so the server sends what it is about, never text.
/** A Notification, by its kind, with what the web app words it from. */
export const Notification = Schema.Union([NewFriendNotification]);

/** How many unread Notifications the User can see. */
export const UnreadCount = Schema.Struct({ count: Schema.Int });

/** The User has no Notification with that id. A plain tagged struct on the wire. */
export const NotificationNotFound = Schema.TaggedStruct(
  "NotificationNotFound",
  {}
);
