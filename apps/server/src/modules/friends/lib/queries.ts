import { Effect, Option, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { Friend, Inviter } from "@wishlist/contracts/friends/friend";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const Token = Schema.Struct({ inviteToken: Schema.String });

const Pair = Schema.Struct({
  firstUserId: Schema.String,
  secondUserId: Schema.String,
});

/** The Friends of `userId`, each with the date they became Friends. */
const friendsQuery = (userId: string) =>
  db
    .selectFrom("friendships")
    .innerJoin("users", (join) =>
      join.on((eb) =>
        eb.or([
          eb.and([
            eb("friendships.firstUserId", "=", userId),
            eb("users.id", "=", eb.ref("friendships.secondUserId")),
          ]),
          eb.and([
            eb("friendships.secondUserId", "=", userId),
            eb("users.id", "=", eb.ref("friendships.firstUserId")),
          ]),
        ])
      )
    )
    .select([
      "users.id",
      "users.displayName",
      "users.handle",
      "friendships.createdAt as friendsSince",
    ]);

/**
 * The queries of Friends and Invite links. A SqlError, or a row that does not
 * decode, is a defect.
 */
export const makeFriendsQueries = Effect.gen(function* makeFriendsQueries() {
  const execute = yield* executor;

  /** Sets the User's token to what `value` makes of `token`; answers the token kept. */
  const setToken = (value: (token: string) => string | RawBuilder<string>) =>
    SqlSchema.findOne({
      Request: Schema.Struct({ token: Schema.String, userId: Schema.String }),
      Result: Token,
      execute: ({ token, userId }) =>
        execute(
          db
            .updateTable("users")
            .set({ inviteToken: value(token) })
            .where("id", "=", userId)
            .returning("inviteToken")
        ),
    });

  // `token` is kept only while the User has none: a race of two first reads
  // ends on one token.
  const keepOrSetToken = setToken(
    (token) => sql<string>`coalesce(invite_token, ${token})`
  );

  const replaceToken = setToken((token) => token);

  const inviterWithToken = SqlSchema.findOneOption({
    Request: Schema.String,
    Result: Inviter,
    execute: (token) =>
      execute(
        db
          .selectFrom("users")
          .select(["id", "displayName", "handle"])
          .where("inviteToken", "=", token)
      ),
  });

  const insertFriendship = SqlSchema.void({
    Request: Pair,
    execute: (pair) =>
      execute(
        db
          .insertInto("friendships")
          .values(pair)
          .onConflict((conflict) =>
            conflict.columns(["firstUserId", "secondUserId"]).doNothing()
          )
      ),
  });

  const friendsOf = SqlSchema.findAll({
    Request: Schema.String,
    Result: Friend,
    execute: (userId) =>
      execute(
        friendsQuery(userId).orderBy("users.displayName").orderBy("users.id")
      ),
  });

  const friendWithHandle = SqlSchema.findOneOption({
    Request: Schema.Struct({ handle: Schema.String, userId: Schema.String }),
    Result: Friend,
    execute: ({ handle, userId }) =>
      execute(friendsQuery(userId).where("users.handle", "=", handle)),
  });

  const friendship = SqlSchema.findOneOption({
    Request: Pair,
    Result: Schema.Struct({ firstUserId: Schema.String }),
    execute: ({ firstUserId, secondUserId }) =>
      execute(
        db
          .selectFrom("friendships")
          .select("firstUserId")
          .where("firstUserId", "=", firstUserId)
          .where("secondUserId", "=", secondUserId)
      ),
  });

  return {
    friendship: (pair: typeof Pair.Type) =>
      friendship(pair).pipe(Effect.map(Option.isSome), Effect.orDie),
    friendWithHandle: (userId: string, handle: string) =>
      friendWithHandle({ handle, userId }).pipe(Effect.orDie),
    friendsOf: (userId: string) => friendsOf(userId).pipe(Effect.orDie),
    insertFriendship: (pair: typeof Pair.Type) =>
      insertFriendship(pair).pipe(Effect.orDie),
    inviterWithToken: (token: string) =>
      inviterWithToken(token).pipe(Effect.orDie),
    keepOrSetToken: (userId: string, token: string) =>
      keepOrSetToken({ token, userId }).pipe(
        Effect.map(({ inviteToken }) => inviteToken),
        Effect.orDie
      ),
    replaceToken: (userId: string, token: string) =>
      replaceToken({ token, userId }).pipe(
        Effect.map(({ inviteToken }) => inviteToken),
        Effect.orDie
      ),
  };
});
