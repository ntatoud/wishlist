import { Schema } from "effect";

/** A Friend of the signed-in User, and since when they are Friends. */
export class Friend extends Schema.Class<
  Friend,
  { readonly brand: unique symbol }
>("Friend")({
  displayName: Schema.String,
  friendsSince: Schema.DateTimeUtcFromDate,
  handle: Schema.String,
  id: Schema.String,
}) {}

/**
 * The token of a User's Invite link: 128 random bits in base64url, 22
 * characters. The link is `/invite/<token>`.
 */
export const InviteLink = Schema.Struct({ token: Schema.String });

/** The shape of every Invite link token; anything else is no invite. */
export const INVITE_TOKEN_PATTERN = /^[\w-]{22}$/u;

/** The User an Invite link belongs to. */
export const Inviter = Schema.Struct({
  displayName: Schema.String,
  handle: Schema.String,
  id: Schema.String,
});

/** Whose Invite link a token is, as anyone holding it may read. */
export const Invite = Schema.Struct({ inviter: Inviter });

/**
 * An accepted Invite link: the inviter's Handle, now a Friend, unless the link
 * was the User's own.
 */
export const AcceptedInvite = Schema.Struct({ inviterHandle: Schema.String });

/** The User is not the caller's Friend, or no User has that Handle. A plain tagged struct on the wire. */
export const FriendNotFound = Schema.TaggedStruct("FriendNotFound", {});

/**
 * No Invite link has this token: it never existed, or its User regenerated it
 * away. The same answer for both. A plain tagged struct on the wire.
 */
export const InviteNotFound = Schema.TaggedStruct("InviteNotFound", {});
