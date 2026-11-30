import { Auth } from "@yielded/auth";
import { Effect, Layer, Option } from "effect";

import {
  Authenticated,
  SignedOut,
} from "@wishlist/contracts/auth/authenticated";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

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

    return Effect.fn("Authenticated")(function* authenticated(httpEffect) {
      // yielded's request boundary (`withAuth`) puts the AuthRequest in every
      // request; without it, the routes were mounted without `withAuth`.
      const request = yield* Effect.serviceOption(Auth.AuthRequest);

      if (Option.isNone(request)) {
        return yield* Effect.die(
          new Error(
            "Authenticated runs inside withAuth, which reads the Session."
          )
        );
      }

      const session = yield* auth
        .getSession()
        .pipe(
          Effect.provideService(Auth.AuthRequest, request.value),
          Effect.orDie
        );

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
