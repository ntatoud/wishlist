import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { Friend } from "@wishlist/contracts/friends/friend";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const Token = Schema.Struct({ inviteToken: Schema.String });

const Inviter = Schema.Struct({
  displayName: Schema.String,
  id: Schema.String,
});

const Pair = Schema.Struct({
  firstUserId: Schema.String,
  secondUserId: Schema.String,
});

/**
 * The queries of Friends and Invite links. A SqlError, or a row that does not
 * decode, is a defect.
 */
export const makeFriendsQueries = Effect.gen(function* makeFriendsQueries() {
  const execute = yield* executor;

  // `token` is kept only while the User has none: a race of two first reads
  // ends on one token.
  const keepOrSetToken = SqlSchema.findOne({
    Request: Schema.Struct({ token: Schema.String, userId: Schema.String }),
    Result: Token,
    execute: ({ token, userId }) =>
      execute(
        db
          .updateTable("users")
          .set({ inviteToken: sql<string>`coalesce(invite_token, ${token})` })
          .where("id", "=", userId)
          .returning("inviteToken")
      ),
  });

  const replaceToken = SqlSchema.findOne({
    Request: Schema.Struct({ token: Schema.String, userId: Schema.String }),
    Result: Token,
    execute: ({ token, userId }) =>
      execute(
        db
          .updateTable("users")
          .set({ inviteToken: token })
          .where("id", "=", userId)
          .returning("inviteToken")
      ),
  });

  const inviterWithToken = SqlSchema.findOneOption({
    Request: Schema.String,
    Result: Inviter,
    execute: (token) =>
      execute(
        db
          .selectFrom("users")
          .select(["id", "displayName"])
          .where("inviteToken", "=", token)
          .where("enabled", "=", true)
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
            "friendships.createdAt as friendsSince",
          ])
          .orderBy("users.displayName")
          .orderBy("users.id")
      ),
  });

  return {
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
