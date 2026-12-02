import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { executor } from "@wishlist/effect-kysely/kysely";

import { countColumn, db, makeCountRows } from "#/modules/database/index.ts";

/**
 * The Audience of a Wishlist, as the Owner reads it. A Some that names nobody,
 * as two racing deletes can leave it (ADR 0010), reads as Only me.
 */
export const audienceColumn = sql`CASE
  WHEN wishlists.audience <> 'some' THEN
    json_build_object('kind', wishlists.audience)
  WHEN EXISTS (SELECT 1 FROM wishlist_audience_circles
      WHERE wishlist_id = wishlists.id)
    OR EXISTS (SELECT 1 FROM wishlist_audience_friends
      WHERE wishlist_id = wishlists.id) THEN json_build_object(
    'kind', 'some',
    'circleIds', COALESCE(
      (SELECT json_agg(circle_id ORDER BY circle_id)
        FROM wishlist_audience_circles WHERE wishlist_id = wishlists.id),
      '[]'::json),
    'friendIds', COALESCE(
      (SELECT json_agg(friend_id ORDER BY friend_id)
        FROM wishlist_audience_friends WHERE wishlist_id = wishlists.id),
      '[]'::json))
  ELSE json_build_object('kind', 'only-me')
END`.as("audience");

// `in ()` is no valid SQL: naming none holds none.
const zeroWhenEmpty = (
  ids: readonly string[],
  count: () => Effect.Effect<number>
) => (ids.length === 0 ? Effect.succeed(0) : count());

const Members = Schema.Struct({
  circleIds: Schema.Array(Schema.String),
  friendIds: Schema.Array(Schema.String),
  wishlistId: Schema.String,
});

/**
 * The queries of the Circles and Friends a Some names. `countLocked*` lock what they
 * count `for share`: a delete of a Circle, or an end of a Friendship, waits
 * for the transaction that named it, then takes it out of the Audience.
 */
export const makeAudienceQueries = Effect.gen(function* makeAudienceQueries() {
  const execute = yield* executor;
  const countRows = yield* makeCountRows;

  // `for update`: what deletes these rows (a Circle's delete, a Friendship's
  // end) waits for the change of Audience that clears them, or the other way.
  const lockRows = SqlSchema.void({
    Request: Schema.String,
    execute: (wishlistId) =>
      execute(
        db
          .selectFrom("wishlistAudienceCircles")
          .select("circleId")
          .where("wishlistId", "=", wishlistId)
          .forUpdate()
      ).pipe(
        Effect.andThen(
          execute(
            db
              .selectFrom("wishlistAudienceFriends")
              .select("friendId")
              .where("wishlistId", "=", wishlistId)
              .forUpdate()
          )
        )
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

  return {
    /** How many of `ids` are Circles of `ownerId`, each locked. */
    countLockedCircles: (ownerId: string, ids: readonly string[]) =>
      zeroWhenEmpty(ids, () =>
        countRows(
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
            .select(countColumn)
        )
      ),
    /** How many of `ids` are Friends of `ownerId`, each Friendship locked. */
    countLockedFriends: (ownerId: string, ids: readonly string[]) =>
      zeroWhenEmpty(ids, () =>
        countRows(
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
            .select(countColumn)
        )
      ),
    /** Locks the rows naming the Wishlist's current Circles and Friends. */
    lockRows: (wishlistId: string) => lockRows(wishlistId).pipe(Effect.orDie),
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
