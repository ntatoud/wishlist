import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

/** The Audience of a Wishlist, as the Owner reads it. */
export const audienceColumn = sql`CASE wishlists.audience
  WHEN 'some' THEN json_build_object(
    'kind', 'some',
    'circleIds', COALESCE(
      (SELECT json_agg(circle_id ORDER BY circle_id)
        FROM wishlist_audience_circles WHERE wishlist_id = wishlists.id),
      '[]'::json),
    'friendIds', COALESCE(
      (SELECT json_agg(friend_id ORDER BY friend_id)
        FROM wishlist_audience_friends WHERE wishlist_id = wishlists.id),
      '[]'::json))
  ELSE json_build_object('kind', wishlists.audience)
END`.as("audience");

const OwnerIds = Schema.Struct({
  ids: Schema.Array(Schema.String),
  ownerId: Schema.String,
});

const Count = Schema.Struct({ count: Schema.Int });

// `count` is a bigint, which drivers answer as a string.
const count = sql<number>`count(*)::int`.as("count");

const Members = Schema.Struct({
  circleIds: Schema.Array(Schema.String),
  friendIds: Schema.Array(Schema.String),
  wishlistId: Schema.String,
});

/**
 * The queries of the Circles and Friends a Some names. `held*` lock what they
 * count `for share`: a delete of a Circle, or an end of a Friendship, waits
 * for the transaction that named it, then takes it out of the Audience.
 */
export const makeAudienceQueries = Effect.gen(function* makeAudienceQueries() {
  const execute = yield* executor;

  const heldCircles = SqlSchema.findOne({
    Request: OwnerIds,
    Result: Count,
    execute: ({ ids, ownerId }) =>
      execute(
        db
          .selectFrom(
            db
              .selectFrom("circles")
              .select("id")
              .where("ownerId", "=", ownerId)
              .where("id", "in", ids)
              .forShare()
              .as("held")
          )
          .select(count)
      ),
  });

  const heldFriends = SqlSchema.findOne({
    Request: OwnerIds,
    Result: Count,
    execute: ({ ids, ownerId }) =>
      execute(
        db
          .selectFrom(
            db
              .selectFrom("friendships")
              .select("firstUserId")
              .where((eb) =>
                eb.or([
                  eb.and([
                    eb("firstUserId", "=", ownerId),
                    eb("secondUserId", "in", ids),
                  ]),
                  eb.and([
                    eb("secondUserId", "=", ownerId),
                    eb("firstUserId", "in", ids),
                  ]),
                ])
              )
              .forShare()
              .as("held")
          )
          .select(count)
      ),
  });

  const clear = SqlSchema.void({
    Request: Schema.String,
    execute: (wishlistId) =>
      execute(
        db
          .deleteFrom("wishlistAudienceCircles")
          .where("wishlistId", "=", wishlistId)
      ).pipe(
        Effect.andThen(
          execute(
            db
              .deleteFrom("wishlistAudienceFriends")
              .where("wishlistId", "=", wishlistId)
          )
        )
      ),
  });

  const insertCircles = SqlSchema.void({
    Request: Members,
    execute: ({ circleIds, wishlistId }) =>
      execute(
        db
          .insertInto("wishlistAudienceCircles")
          .values(circleIds.map((circleId) => ({ circleId, wishlistId })))
      ),
  });

  const insertFriends = SqlSchema.void({
    Request: Members,
    execute: ({ friendIds, wishlistId }) =>
      execute(
        db
          .insertInto("wishlistAudienceFriends")
          .values(friendIds.map((friendId) => ({ friendId, wishlistId })))
      ),
  });

  const counted = (
    query: typeof heldCircles,
    ownerId: string,
    ids: readonly string[]
  ) =>
    ids.length === 0
      ? Effect.succeed(0)
      : query({ ids, ownerId }).pipe(
          Effect.map((row) => row.count),
          Effect.orDie
        );

  return {
    /** How many of `ids` are Circles of `ownerId`, each locked. */
    heldCircles: (ownerId: string, ids: readonly string[]) =>
      counted(heldCircles, ownerId, ids),
    /** How many of `ids` are Friends of `ownerId`, each Friendship locked. */
    heldFriends: (ownerId: string, ids: readonly string[]) =>
      counted(heldFriends, ownerId, ids),
    /** Makes `members` the only Circles and Friends the Wishlist names. */
    replace: (members: typeof Members.Type) =>
      Effect.gen(function* replace() {
        yield* clear(members.wishlistId);

        if (members.circleIds.length > 0) {
          yield* insertCircles(members);
        }

        if (members.friendIds.length > 0) {
          yield* insertFriends(members);
        }
      }).pipe(Effect.orDie),
  };
});
