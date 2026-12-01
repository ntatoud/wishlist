import type { Auth } from "@yielded/auth";
import { Context, Effect, Layer, Option } from "effect";

import { DevSignInUnavailable } from "@wishlist/contracts/auth/dev-sign-in";
import { EmailAlreadyUsed } from "@wishlist/contracts/auth/email-already-used";
import { SignInRefused } from "@wishlist/contracts/auth/sign-in";
import type { SignInInput } from "@wishlist/contracts/auth/sign-in";
import { SignedUpUser } from "@wishlist/contracts/auth/sign-up";
import type { SignUpInput } from "@wishlist/contracts/auth/sign-up";
import { HandleAlreadyUsed } from "@wishlist/contracts/users/handle";

import { DevTools } from "#/env.ts";
import { AppAuth } from "#/modules/auth/lib/auth.ts";
import { DEV_USER_PASSWORD } from "#/modules/auth/lib/dev-users.ts";
import { makeUserQueries } from "#/modules/auth/lib/queries.ts";

/**
 * Sign-up. yielded registers without saying whether the email was free: when
 * another User holds it, it accepts and creates nothing. So Sign-up checks the
 * email and the Handle first, and after registering looks for the User it
 * asked for, by the id it handed to the registration; the unique email and
 * Handle are the backstop of a race.
 *
 * Sign-in takes an email or a Handle: yielded signs in by email alone, so a
 * Handle is first read as its User's email. Every refusal is the same
 * SignInRefused.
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
      typeof EmailAlreadyUsed.Type | typeof HandleAlreadyUsed.Type,
      Auth.AuthRequest
    >;
    readonly signIn: (
      input: typeof SignInInput.Type
    ) => Effect.Effect<void, typeof SignInRefused.Type, Auth.AuthRequest>;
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
        queries
          .userWithEmail(email)
          .pipe(
            Effect.flatMap((user) =>
              Option.isSome(user)
                ? Effect.fail(EmailAlreadyUsed.make({}))
                : Effect.void
            )
          );

      const refuseUsedHandle = (handle: string) =>
        queries
          .userWithHandle(handle)
          .pipe(
            Effect.flatMap((user) =>
              Option.isSome(user)
                ? Effect.fail(HandleAlreadyUsed.make({}))
                : Effect.void
            )
          );

      const refuseUsed = (input: typeof SignUpInput.Type) =>
        refuseUsedEmail(input.email).pipe(
          Effect.andThen(refuseUsedHandle(input.handle))
        );

      const signUp = Effect.fn("Users.signUp")(function* signUp(
        input: typeof SignUpInput.Type
      ) {
        yield* refuseUsed(input);

        const id = yield* queries.newUserId;

        // A failed registration: the email or the Handle was taken in between
        // (a unique key refused the User), or it is a defect.
        yield* auth
          .register({
            email: input.email,
            newPassword: input.password,
            registration: {
              displayName: input.displayName,
              handle: input.handle,
              id,
            },
            requestId: id,
          })
          .pipe(
            Effect.catchCause((cause) =>
              refuseUsed(input).pipe(Effect.andThen(Effect.die(cause)))
            )
          );

        // yielded accepted without creating the User: another one holds the
        // email.
        const user = yield* queries
          .userWithId(id)
          .pipe(
            Effect.flatMap(Effect.fromOption(() => EmailAlreadyUsed.make({})))
          );

        yield* auth
          .signIn({ email: input.email, password: input.password })
          .pipe(Effect.orDie);

        return SignedUpUser.make(user);
      });

      // A Handle may start with its `@`; an email has its `@` further on.
      const emailOf = (login: string) =>
        login.slice(1).includes("@")
          ? Effect.succeed(login)
          : queries.userWithHandle(login.replace(/^@/u, "")).pipe(
              Effect.flatMap(Effect.fromOption(() => SignInRefused.make({}))),
              Effect.map((user) => user.email)
            );

      const signIn = Effect.fn("Users.signIn")(function* signIn(
        input: typeof SignInInput.Type
      ) {
        const email = yield* emailOf(input.login);

        // Any other failure is the server's, not a wrong password.
        yield* auth
          .signIn({ email, password: input.password })
          .pipe(
            Effect.catch((error) =>
              error._tag === "PasswordRejected"
                ? Effect.fail(SignInRefused.make({}))
                : Effect.die(error)
            )
          );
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

      return Users.of({ devSignIn, signIn, signUp });
    })
  );
}
