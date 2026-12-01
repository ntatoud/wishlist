import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { Friends } from "#/modules/friends/lib/service.ts";

export const FriendsHandlers = HttpApiBuilder.group(
  Api,
  "friends",
  Effect.fn(function* FriendsHandlers(handlers) {
    const friends = yield* Friends;

    return handlers.handleAll({
      accept: ({ params }) =>
        CurrentUser.use(({ id }) => friends.accept(id, params.token)),
      friend: ({ params }) =>
        CurrentUser.use(({ id }) => friends.friend(id, params.handle)),
      invite: ({ params }) => friends.invite(params.token),
      inviteLink: () => CurrentUser.use(({ id }) => friends.inviteLink(id)),
      list: () => CurrentUser.use(({ id }) => friends.list(id)),
      removal: ({ params }) =>
        CurrentUser.use(({ id }) => friends.removal(id, params.handle)),
      remove: ({ params }) =>
        CurrentUser.use(({ id }) => friends.remove(id, params.handle)),
      regenerateInviteLink: () =>
        CurrentUser.use(({ id }) => friends.regenerateInviteLink(id)),
    });
  })
);
