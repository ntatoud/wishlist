import { Effect } from "effect";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * `feedback_sends`, one row per Feedback a User sent, for the limit per User:
 * who and when, nothing of what they wrote, and no link to the issue it files.
 * A send deletes the rows past the window, so none outlives it by much.
 */
export const createFeedbackSends = Effect.gen(function* createFeedbackSends() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("feedback_sends")
      .addColumn("user_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("sent_at", "timestamptz", (column) => column.notNull())
  );

  yield* execute(
    schema
      .createIndex("feedback_sends_user_id_sent_at")
      .on("feedback_sends")
      .columns(["user_id", "sent_at"])
  );

  yield* execute(
    schema
      .createIndex("feedback_sends_sent_at")
      .on("feedback_sends")
      .column("sent_at")
  );
});
