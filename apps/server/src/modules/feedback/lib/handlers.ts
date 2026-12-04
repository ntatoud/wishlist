import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@zenvie/contracts/api";
import { CurrentUser } from "@zenvie/contracts/auth/current-user";

import { Feedback } from "#/modules/feedback/lib/service.ts";

export const FeedbackHandlers = HttpApiBuilder.group(
  Api,
  "feedback",
  Effect.fn(function* FeedbackHandlers(handlers) {
    const feedback = yield* Feedback;

    return handlers.handleAll({
      send: ({ payload }) =>
        CurrentUser.use(({ id }) => feedback.send(id, payload)),
    });
  })
);
