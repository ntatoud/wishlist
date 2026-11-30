import { Auth, Operations } from "@yielded/auth";
import { Effect, Option } from "effect";

import { DEV_USERS } from "@wishlist/contracts/auth/dev-sign-in";

import { AppAuth } from "#/modules/auth/lib/auth.ts";
import { DEV_USER_PASSWORD } from "#/modules/auth/lib/dev-users.ts";
import { AuthLive } from "#/modules/auth/lib/live.ts";
import { makeUserQueries } from "#/modules/auth/lib/queries.ts";

/**
 * yielded's request context for a trusted local caller, such as a script: a
 * guest, with no incoming credentials, whose issued credentials (none, for a
 * registration) go nowhere.
 */
const localRequest = Auth.AuthRequest.of({
  credentialCommandSink: () => Effect.void,
  credentials: {},
  invocation: Operations.guest,
});

/**
 * Creates the dev Users (`DEV_USERS`) with `DEV_USER_PASSWORD` and their Role,
 * through yielded's registration as Sign-up does, but without a request. A User
 * already there is kept as is, so it can run again.
 */
export const seedDevUsers = Effect.gen(function* seedDevUsers() {
  const queries = yield* makeUserQueries;
  const auth = yield* AppAuth;

  for (const { displayName, email, handle, role } of DEV_USERS) {
    if (Option.isSome(yield* queries.userWithEmail(email))) {
      yield* Effect.logInfo(`Kept ${email}: it already exists`);
      continue;
    }

    const id = yield* queries.newUserId;

    yield* auth
      .register({
        email,
        newPassword: DEV_USER_PASSWORD,
        registration: { displayName, handle, id },
        requestId: id,
      })
      .pipe(
        Effect.provideService(Auth.AuthRequest, localRequest),
        Effect.orDie
      );

    // Sign-up never grants a Role: only the seed sets one, after registering.
    yield* queries.setRole(id, role);

    yield* Effect.logInfo(`Created ${email}`);
  }
}).pipe(Effect.provide(AuthLive));
