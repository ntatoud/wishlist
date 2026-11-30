import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import {
  AcceptedInvite,
  Friend,
  FriendNotFound,
  Invite,
  InviteLink,
  InviteNotFound,
} from "#/friends/friend.ts";

const TokenParams = { token: Schema.String };

/**
 * Friends and Invite links. Every endpoint needs a Session (401 without, 403
 * without its Permission) but `invite`, which anyone holding the token reads.
 */
export class FriendsApi extends HttpApiGroup.make("friends")
  .add(
    HttpApiEndpoint.get("list", "/friends", {
      success: Schema.Array(Friend),
    })
      .annotate(RequiredPermission, "friends:list")
      .middleware(Authenticated)
  )
  .add(
    // By Handle, in any letter case. 404 for a User who is not a Friend, the
    // caller included.
    HttpApiEndpoint.get("friend", "/friends/:handle", {
      error: FriendNotFound.pipe(HttpApiSchema.status(404)),
      params: { handle: Schema.String },
      success: Friend,
    })
      .annotate(RequiredPermission, "friends:read")
      .middleware(Authenticated)
  )
  .add(
    // Creates the link on first use.
    HttpApiEndpoint.get("inviteLink", "/friends/invite-link", {
      success: InviteLink,
    })
      .annotate(RequiredPermission, "invite-link:read")
      .middleware(Authenticated)
  )
  .add(
    // The old token stops working at once; Friendships stay.
    HttpApiEndpoint.post("regenerateInviteLink", "/friends/invite-link", {
      success: InviteLink,
    })
      .annotate(RequiredPermission, "invite-link:regenerate")
      .middleware(Authenticated)
  )
  .add(
    HttpApiEndpoint.get("invite", "/invites/:token", {
      error: InviteNotFound.pipe(HttpApiSchema.status(404)),
      params: TokenParams,
      success: Invite,
    })
  )
  .add(
    // Already Friends is no error; the User's own link creates nothing.
    HttpApiEndpoint.post("accept", "/invites/:token/accept", {
      error: InviteNotFound.pipe(HttpApiSchema.status(404)),
      params: TokenParams,
      success: AcceptedInvite,
    })
      .annotate(RequiredPermission, "friends:add")
      .middleware(Authenticated)
  ) {}
