import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import { FeedbackInput, FeedbackLimitReached } from "#/feedback/feedback.ts";
import { HTTP_TOO_MANY_REQUESTS } from "#/http-status.ts";

export class FeedbackApi extends HttpApiGroup.make("feedback")
  .add(
    HttpApiEndpoint.post("send", "/feedback", {
      error: FeedbackLimitReached.pipe(
        HttpApiSchema.status(HTTP_TOO_MANY_REQUESTS)
      ),
      payload: FeedbackInput,
    })
      .annotate(RequiredPermission, "feedback:send")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Sends a Feedback: a Bug, an Idea or Other, with its text (10 to 2,000 characters) and where it was sent from. For now the server only logs the issue it would file. 400 when the text breaks its rules; 429 FeedbackLimitReached, with when the User can send again, past 30 in 24 hours.",
        })
      )
  )
  .annotateMerge(
    OpenApi.annotations({
      description:
        "Feedback on the app, from a signed-in User. Without a Session, every endpoint answers 401.",
    })
  ) {}
