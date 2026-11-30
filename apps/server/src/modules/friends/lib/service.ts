import { Context, Effect, Layer, Option } from "effect";
import { Base64Url } from "effect/encoding";

import type { Friend } from "@wishlist/contracts/friends/friend";
import {
  AcceptedInvite,
  FriendNotFound,
  INVITE_TOKEN_PATTERN,
  Invite,
  InviteLink,
  InviteNotFound,
} from "@wishlist/contracts/friends/friend";

import { makeFriendsQueries } from "#/modules/friends/lib/queries.ts";

const TOKEN_BYTES = 16;

/** A User id; anything else is no User, answered before Postgres refuses it. */
const USER_ID_PATTERN =
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu;

/** 128 random bits, base64url: 22 characters. */
const newToken = Effect.sync(() =>
  Base64Url.encode(
    globalThis.crypto.getRandomValues(new Uint8Array(TOKEN_BYTES))
  )
);

/**
 * Friends and Invite links. Accepting a link makes both Users Friends at once:
 * sending it was the inviter's consent. Already Friends is no error, and a
 * User's own link creates nothing.
 */
export class Friends extends Context.Service<
  Friends,
  {
    readonly list: (userId: string) => Effect.Effect<readonly Friend[]>;
    readonly friend: (
      userId: string,
      friendId: string
    ) => Effect.Effect<Friend, typeof FriendNotFound.Type>;
    readonly inviteLink: (
      userId: string
    ) => Effect.Effect<typeof InviteLink.Type>;
    readonly regenerateInviteLink: (
      userId: string
    ) => Effect.Effect<typeof InviteLink.Type>;
    readonly invite: (
      token: string
    ) => Effect.Effect<typeof Invite.Type, typeof InviteNotFound.Type>;
    readonly accept: (
      userId: string,
      token: string
    ) => Effect.Effect<typeof AcceptedInvite.Type, typeof InviteNotFound.Type>;
  }
>()("@wishlist/server/friends/Friends") {
  static readonly layer = Layer.effect(
    Friends,
    Effect.gen(function* layer() {
      const queries = yield* makeFriendsQueries;

      // A token of another shape is answered before the query: Postgres
      // refuses some bytes (NUL) outright, which would be a 500.
      const inviterWithToken = (token: string) =>
        (INVITE_TOKEN_PATTERN.test(token)
          ? queries.inviterWithToken(token)
          : Effect.succeedNone
        ).pipe(
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.fail(InviteNotFound.make({})),
              onSome: Effect.succeed,
            })
          )
        );

      const inviteLink = Effect.fn("Friends.inviteLink")(function* inviteLink(
        userId: string
      ) {
        const token = yield* newToken;

        return InviteLink.make({
          token: yield* queries.keepOrSetToken(userId, token),
        });
      });

      const regenerateInviteLink = Effect.fn("Friends.regenerateInviteLink")(
        function* regenerateInviteLink(userId: string) {
          const token = yield* newToken;

          return InviteLink.make({
            token: yield* queries.replaceToken(userId, token),
          });
        }
      );

      const invite = Effect.fn("Friends.invite")(function* invite(
        token: string
      ) {
        return Invite.make({ inviter: yield* inviterWithToken(token) });
      });

      const accept = Effect.fn("Friends.accept")(function* accept(
        userId: string,
        token: string
      ) {
        const inviter = yield* inviterWithToken(token);

        if (inviter.id !== userId) {
          // The smaller id first, as `friendships` requires. Canonical uuids
          // are lowercase hex at fixed positions: they sort as strings the way
          // Postgres sorts them.
          const [firstUserId, secondUserId] =
            userId < inviter.id ? [userId, inviter.id] : [inviter.id, userId];

          yield* queries.insertFriendship({ firstUserId, secondUserId });
        }

        return AcceptedInvite.make({ inviterId: inviter.id });
      });

      const friend = Effect.fn("Friends.friend")(function* friend(
        userId: string,
        friendId: string
      ) {
        const found = USER_ID_PATTERN.test(friendId)
          ? yield* queries.friendOf(userId, friendId)
          : Option.none();

        if (Option.isNone(found)) {
          return yield* Effect.fail(FriendNotFound.make({}));
        }

        return found.value;
      });

      return Friends.of({
        accept,
        friend,
        invite,
        inviteLink,
        list: (userId) =>
          queries.friendsOf(userId).pipe(Effect.withSpan("Friends.list")),
        regenerateInviteLink,
      });
    })
  );
}
