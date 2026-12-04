import { Context, DateTime, Duration, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";

import {
  FEEDBACK_LIMIT,
  FEEDBACK_WINDOW_HOURS,
  FeedbackLimitReached,
} from "@wishlist/contracts/feedback/feedback";
import type { FeedbackInput } from "@wishlist/contracts/feedback/feedback";

import { inTransaction } from "#/modules/database/index.ts";
import { feedbackIssue } from "#/modules/feedback/lib/issue.ts";
import { makeFeedbackQueries } from "#/modules/feedback/lib/queries.ts";

const WINDOW = Duration.hours(FEEDBACK_WINDOW_HOURS);

/**
 * Feedback from signed-in Users, at most `FEEDBACK_LIMIT` per User in
 * `FEEDBACK_WINDOW_HOURS`, counted from `feedback_sends`, which keeps who
 * sent one and when, never what or which issue. For now a Feedback is only
 * logged as the issue it would file.
 */
export class Feedback extends Context.Service<
  Feedback,
  {
    readonly send: (
      userId: string,
      input: typeof FeedbackInput.Type
    ) => Effect.Effect<void, typeof FeedbackLimitReached.Type>;
  }
>()("@wishlist/server/feedback/Feedback") {
  static readonly layer = Layer.effect(
    Feedback,
    Effect.gen(function* layer() {
      const queries = yield* makeFeedbackQueries;
      const sql = yield* SqlClient.SqlClient;

      // The lock on the User holds the limit when two sends race.
      const reserveSend = Effect.fn("Feedback.reserveSend")(
        function* reserveSend(userId: string, now: DateTime.Utc) {
          yield* queries.lockUser(userId);

          const since = DateTime.subtractDuration(now, WINDOW);

          const sent = yield* queries.sentSince(
            userId,
            DateTime.toDateUtc(since)
          );

          if (sent.count >= FEEDBACK_LIMIT && sent.first !== null) {
            return yield* Effect.fail(
              FeedbackLimitReached.make({
                retryAt: DateTime.addDuration(
                  DateTime.fromDateUnsafe(sent.first),
                  WINDOW
                ),
              })
            );
          }

          return yield* queries.insert(userId, DateTime.toDateUtc(now));
        },
        inTransaction(sql)
      );

      const send = Effect.fn("Feedback.send")(function* send(
        userId: string,
        input: typeof FeedbackInput.Type
      ) {
        const now = yield* DateTime.now;

        yield* reserveSend(userId, now);

        // Every User's rows past the window, outside the User's lock: no
        // row outlives the window by more than the next send.
        yield* queries.prune(
          DateTime.toDateUtc(DateTime.subtractDuration(now, WINDOW))
        );

        yield* Effect.logInfo("Feedback not filed", feedbackIssue(input));
      });

      return Feedback.of({ send });
    })
  );
}
