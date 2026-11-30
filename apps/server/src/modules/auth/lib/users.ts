import { randomUUID } from "node:crypto";

import { executor } from "@wishlist/effect-kysely/kysely";
import { Password, Schema as AuthSchema } from "@yielded/auth";
import { Effect, Layer, Schema } from "effect";

import { AppAuth } from "#/modules/auth/lib/auth.ts";
import { Persistence } from "#/modules/auth/lib/storage.ts";
import { db } from "#/modules/database/index.ts";

const DisplayNameRow = Schema.Struct({ displayName: Schema.String });

/**
 * Sign-up's User row, written in yielded's registration transaction, with the
 * id Sign-up picked and a first auth revision.
 */
export const ProvisioningLive = Layer.effect(
  Persistence.Provisioning,
  Effect.gen(function* ProvisioningLive() {
    const execute = yield* executor;

    return {
      password: Effect.fn("Users.provision")(
        function* provision({ identifier, registration }) {
          const [row] = yield* execute(
            db
              .insertInto("users")
              .values({
                authRevision: randomUUID(),
                displayName: registration.displayName,
                email: identifier.value,
                id: registration.id,
              })
              .returning("id")
          );

          return yield* Schema.decodeUnknownEffect(AuthSchema.SubjectId)(
            row?.id
          );
        },
        Effect.mapError(() => Password.PasswordUnavailable.make({}))
      ),
    };
  })
);

/** What a Session carries: the User's display name. */
export const SessionClaimsLive = Layer.effect(
  AppAuth.strategies.password.SessionClaims,
  Effect.gen(function* SessionClaimsLive() {
    const execute = yield* executor;

    return {
      resolve: ({ subjectId }) =>
        execute(
          db
            .selectFrom("users")
            .select("displayName")
            .where("id", "=", subjectId)
            .where("enabled", "=", true)
        ).pipe(
          Effect.flatMap(([row]) =>
            Schema.decodeUnknownEffect(DisplayNameRow)(row)
          ),
          Effect.mapError(() => Password.PasswordUnavailable.make({})),
          Effect.withSpan("Users.sessionClaims")
        ),
    };
  })
);
