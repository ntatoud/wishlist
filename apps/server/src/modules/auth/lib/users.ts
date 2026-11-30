import { randomUUID } from "node:crypto";

import { Password, Schema as AuthSchema } from "@yielded/auth";
import { Effect, Layer, Schema } from "effect";

import { AppAuth } from "#/modules/auth/lib/auth.ts";
import { makeUserQueries } from "#/modules/auth/lib/queries.ts";
import { Persistence } from "#/modules/auth/lib/storage.ts";

/**
 * Sign-up's User row, written in yielded's registration transaction, with the
 * id Sign-up picked and a first auth revision.
 */
export const ProvisioningLive = Layer.effect(
  Persistence.Provisioning,
  Effect.gen(function* ProvisioningLive() {
    const queries = yield* makeUserQueries;

    return {
      password: Effect.fn("Users.provision")(
        function* provision({ identifier, registration }) {
          const { id } = yield* queries.insertUser({
            authRevision: randomUUID(),
            displayName: registration.displayName,
            email: identifier.value,
            handle: registration.handle,
            id: registration.id,
          });

          return yield* Schema.decodeEffect(AuthSchema.SubjectId)(id);
        },
        // yielded only takes PasswordUnavailable: keep the cause in the log. A
        // taken email or Handle (two Sign-ups racing) ends here too.
        Effect.tapCause((cause) =>
          Effect.logWarning("Could not insert the User", cause)
        ),
        Effect.mapError(() => Password.PasswordUnavailable.make({}))
      ),
    };
  })
);

/** What a Session carries: the User's display name. */
export const SessionClaimsLive = Layer.effect(
  AppAuth.strategies.password.SessionClaims,
  Effect.gen(function* SessionClaimsLive() {
    const queries = yield* makeUserQueries;

    return {
      resolve: Effect.fn("Users.sessionClaims")(
        function* resolve({ subjectId }) {
          const { displayName } = yield* queries.enabledUser(subjectId);

          return { displayName };
        },
        // yielded only takes PasswordUnavailable: keep the cause in the log.
        Effect.tapCause((cause) =>
          Effect.logWarning("Could not read the Session claims", cause)
        ),
        Effect.mapError(() => Password.PasswordUnavailable.make({}))
      ),
    };
  })
);
