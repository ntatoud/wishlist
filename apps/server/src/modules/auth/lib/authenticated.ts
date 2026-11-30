import {
  Authenticated,
  CurrentUser,
  SignedOut,
} from "@wishlist/contracts/auth/authenticated";
import type { Auth } from "@yielded/auth";
import { Effect, Layer } from "effect";
import type { HttpRouter } from "effect/http";

import { AppAuth } from "#/modules/auth/lib/auth.ts";

/**
 * Reads the Session of the request through yielded: without one, or with one
 * no longer valid, the endpoint answers 401 `SignedOut`. A Session store that
 * cannot answer is a defect.
 */
export const AuthenticatedLive = Layer.effect(
  Authenticated,
  Effect.gen(function* AuthenticatedLive() {
    const auth = yield* AppAuth;

    // `withAuth` provides yielded's AuthRequest to every request; the
    // middleware's type only knows it as a requirement of the router, so the
    // read is retyped as yielded does for its own RequireSession.
    const currentSession = auth.getSession() as unknown as Effect.Effect<
      Effect.Success<ReturnType<typeof auth.getSession>>,
      Effect.Error<ReturnType<typeof auth.getSession>>,
      HttpRouter.Request.From<"Requires", Auth.AuthRequest>
    >;

    return Effect.fn("Authenticated")(function* authenticated(httpEffect) {
      const session = yield* Effect.orDie(currentSession);

      if (session === null) {
        return yield* Effect.fail(SignedOut.make({}));
      }

      return yield* Effect.provideService(httpEffect, CurrentUser, {
        displayName: session.claims.displayName,
        id: session.subjectId,
      });
    });
  })
);
