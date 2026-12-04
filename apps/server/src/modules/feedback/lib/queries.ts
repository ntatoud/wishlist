import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { executor } from "@wishlist/effect-kysely/kysely";

import { db, makeLockUser } from "#/modules/database/index.ts";

const Since = Schema.Struct({ since: Schema.Date, userId: Schema.String });

/** The queries of `feedback_sends`. A SqlError is a defect. */
export const makeFeedbackQueries = Effect.gen(function* makeFeedbackQueries() {
  const execute = yield* executor;

  // `count` is a bigint, which the driver reads as text.
  const sentSince = SqlSchema.findOne({
    Request: Since,
    Result: Schema.Struct({
      count: Schema.Int,
      first: Schema.NullOr(Schema.Date),
    }),
    execute: ({ since, userId }) =>
      execute(
        db
          .selectFrom("feedbackSends")
          .select([
            sql<number>`count(*)::int`.as("count"),
            sql<Date | null>`min(sent_at)`.as("first"),
          ])
          .where("userId", "=", userId)
          .where("sentAt", ">", since)
      ),
  });

  const insert = SqlSchema.void({
    Request: Schema.Struct({ sentAt: Schema.Date, userId: Schema.String }),
    execute: (row) => execute(db.insertInto("feedbackSends").values(row)),
  });

  const prune = SqlSchema.void({
    Request: Schema.Date,
    execute: (before) =>
      execute(db.deleteFrom("feedbackSends").where("sentAt", "<=", before)),
  });

  // Rows of one User at one instant are alike: deleting any one of them
  // releases the send.
  const release = SqlSchema.void({
    Request: Schema.Struct({ sentAt: Schema.Date, userId: Schema.String }),
    execute: ({ sentAt, userId }) =>
      execute(
        db.deleteFrom("feedbackSends").where(
          sql`ctid`,
          "=",
          db
            .selectFrom("feedbackSends")
            .select(sql`ctid`.as("ctid"))
            .where("userId", "=", userId)
            .where("sentAt", "=", sentAt)
            .limit(1)
        )
      ),
  });

  return {
    insert: (userId: string, sentAt: Date) =>
      insert({ sentAt, userId }).pipe(Effect.orDie),
    lockUser: yield* makeLockUser,
    /** Every User's rows sent at or before `before`. */
    prune: (before: Date) => prune(before).pipe(Effect.orDie),
    /** Deletes one row of the User sent at `sentAt`: that send no longer counts. */
    release: (userId: string, sentAt: Date) =>
      release({ sentAt, userId }).pipe(Effect.orDie),
    /** How many the User sent after `since`, and when the first of them. */
    sentSince: (userId: string, since: Date) =>
      sentSince({ since, userId }).pipe(Effect.orDie),
  };
});
