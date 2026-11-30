import type { Auth } from "@yielded/auth";
import { Context, Effect, Layer, Option } from "effect";

import { DevSignInUnavailable } from "@wishlist/contracts/auth/dev-sign-in";
import { EmailAlreadyUsed } from "@wishlist/contracts/auth/email-already-used";
import { SignedUpUser } from "@wishlist/contracts/auth/sign-up";
import type { SignUpInput } from "@wishlist/contracts/auth/sign-up";

import { DevTools } from "#/env.ts";
import { AppAuth } from "#/modules/auth/lib/auth.ts";
import { DEV_USER_PASSWORD } from "#/modules/auth/lib/dev-users.ts";
import { makeUserQueries } from "#/modules/auth/lib/queries.ts";

/**
 * Sign-up. yielded registers without saying whether the email was free: when
 * another User holds it, it accepts and creates nothing. So Sign-up checks the
 * email first, and after registering looks for the User it asked for, by the
 * id it handed to the registration; the unique email is the backstop of a
 * race.
 *
 * Dev sign-in, in development only, signs in as a User of `pnpm db:seed` with
 * their shared password.
 */
export class Users extends Context.Service<
  Users,
  {
    readonly signUp: (
      input: typeof SignUpInput.Type
    ) => Effect.Effect<
      SignedUpUser,
      typeof EmailAlreadyUsed.Type,
      Auth.AuthRequest
    >;
    readonly devSignIn: (
      email: string
    ) => Effect.Effect<
      void,
      typeof DevSignInUnavailable.Type,
      Auth.AuthRequest
    >;
  }
>()("@wishlist/server/auth/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* layer() {
      const queries = yield* makeUserQueries;
      const auth = yield* AppAuth;
      const devTools = yield* DevTools;

      const refuseUsedEmail = (email: string) =>
        queries.userWithEmail(email).pipe(
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.void,
              onSome: () => Effect.fail(EmailAlreadyUsed.make({})),
            })
          )
        );

      const signUp = Effect.fn("Users.signUp")(function* signUp(
        input: typeof SignUpInput.Type
      ) {
        yield* refuseUsedEmail(input.email);

        const id = yield* queries.newUserId;

        // A failed registration: the email was taken in between (the unique
        // email refused the User), or it is a defect.
        yield* auth
          .register({
            email: input.email,
            newPassword: input.password,
            registration: { displayName: input.displayName, id },
            requestId: id,
          })
          .pipe(
            Effect.catchCause((cause) =>
              refuseUsedEmail(input.email).pipe(
                Effect.andThen(Effect.die(cause))
              )
            )
          );

        // yielded accepted without creating the User: another one holds the
        // email.
        const user = yield* queries.userWithId(id).pipe(
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.fail(EmailAlreadyUsed.make({})),
              onSome: Effect.succeed,
            })
          )
        );

        yield* auth
          .signIn({ email: input.email, password: input.password })
          .pipe(Effect.orDie);

        return SignedUpUser.make(user);
      });

      // Refused outside development; a failed sign-in means the User was not
      // seeded, or their password changed.
      const devSignIn = Effect.fn("Users.devSignIn")(function* devSignIn(
        email: string
      ) {
        if (!devTools) {
          return yield* Effect.fail(DevSignInUnavailable.make({}));
        }

        return yield* auth.signIn({ email, password: DEV_USER_PASSWORD }).pipe(
          Effect.asVoid,
          Effect.mapError(() => DevSignInUnavailable.make({}))
        );
      });

      return Users.of({ devSignIn, signUp });
    })
  );
}
