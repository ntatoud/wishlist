import { Layer } from "effect";

import { FeedbackHandlers } from "#/modules/feedback/lib/handlers.ts";
import { Feedback } from "#/modules/feedback/lib/service.ts";

/**
 * The Feedback endpoint of the `Api`: a signed-in User sends one, within a
 * limit per User. Requires the database, `withAuth` around the Api routes,
 * and `AuthenticatedLive`.
 */
export const FeedbackModule = FeedbackHandlers.pipe(
  Layer.provide(Feedback.layer)
);
