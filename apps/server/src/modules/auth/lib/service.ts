import { EmailAlreadyUsed } from "@wishlist/contracts/auth/email-already-used";
import { SignedUpUser } from "@wishlist/contracts/auth/sign-up";
import type { SignUpInput } from "@wishlist/contracts/auth/sign-up";
import { executor } from "@wishlist/effect-kysely/kysely";
import type { Auth } from "@yielded/auth";
import { Context, Effect, Layer, Schema } from "effect";
import { SecureRandom } from "effect/crypto";

import { AppAuth } from "#/modules/auth/lib/auth.ts";
import { db } from "#/modules/database/index.ts";

const UserRow = Schema.Struct({
  displayName: Schema.String,
  email: Schema.String,
  id: Schema.String,
});

/**
 * Sign-up: yielded registers the User without saying whether the email was
 * free, so the email is checked first and once more when a step fails, which
 * covers two Sign-ups racing for one email.
 */
export class Users extends Context.Service<
  Users,
  {
    readonly signUp: (
      input: typeof SignUpInput.Type
    ) => Effect.Effect<SignedUpUser, EmailAlreadyUsed, Auth.AuthRequest>;
  }
>()("@wishlist/server/auth/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* layer() {
      const execute = yield* executor;
      const random = yield* SecureRandom.SecureRandom;
      const auth = yield* AppAuth;

      const findByEmail = (email: string) =>
        execute(
          db
            .selectFrom("users")
            .select(["id", "email", "displayName"])
            .where("email", "=", email)
        ).pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(UserRow))),
          Effect.map((rows) => rows[0]),
          Effect.orDie
        );

      const refuseUsedEmail = (email: string) =>
        findByEmail(email).pipe(
          Effect.flatMap((user) =>
            user === undefined
              ? Effect.void
              : Effect.fail(EmailAlreadyUsed.make({}))
          )
        );

      const signUp = Effect.fn("Users.signUp")(function* signUp(
        input: typeof SignUpInput.Type
      ) {
        yield* refuseUsedEmail(input.email);

        // A failed step after the check: the email was taken in between, or
        // it is a defect.
        const orUsedEmail = <A, E>(
          effect: Effect.Effect<A, E, Auth.AuthRequest>
        ) =>
          effect.pipe(
            Effect.catchCause((cause) =>
              refuseUsedEmail(input.email).pipe(
                Effect.andThen(Effect.failCause(cause)),
                Effect.orDie
              )
            )
          );

        yield* orUsedEmail(
          auth.register({
            email: input.email,
            newPassword: input.password,
            registration: { displayName: input.displayName },
            requestId: yield* random.uuidV4(),
          })
        );
        yield* orUsedEmail(
          auth.signIn({ email: input.email, password: input.password })
        );

        const user = yield* findByEmail(input.email);

        return yield* Schema.decodeUnknownEffect(SignedUpUser)(user).pipe(
          Effect.orDie
        );
      });

      return Users.of({ signUp });
    })
  );
}
