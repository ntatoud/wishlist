import { NodeCrypto } from "@effect/platform-node";
import { executor } from "@wishlist/effect-kysely/kysely";
import { PASSWORD_MIN_LENGTH } from "@wishlist/contracts/auth/sign-up";
import {
  EmailDelivery,
  Http,
  Password,
  Proofs,
  Schema as AuthSchema,
} from "@yielded/auth";
import { Effect, Layer, Redacted, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import { Base64Url } from "effect/encoding";

import { AppUrl } from "#/env.ts";
import { AppAuth } from "#/modules/auth/lib/auth.ts";
import { Persistence, storage } from "#/modules/auth/lib/storage.ts";
import { db } from "#/modules/database/index.ts";

const PROOF_KEY_BYTES = 32;

const DisplayNameRow = Schema.Struct({ displayName: Schema.String });

/** Sign-up's User row, written in yielded's registration transaction. */
const ProvisioningLive = Layer.effect(
  Persistence.Provisioning,
  Effect.gen(function* ProvisioningLive() {
    const execute = yield* executor;
    const random = yield* SecureRandom.SecureRandom;

    return {
      password: ({ identifier, registration }) =>
        Effect.gen(function* provision() {
          const authRevision = yield* random.uuidV4();

          const [row] = yield* execute(
            db
              .insertInto("users")
              .values({
                authRevision,
                displayName: registration.displayName,
                email: identifier.value,
              })
              .returning("id")
          );

          return yield* Schema.decodeUnknownEffect(AuthSchema.SubjectId)(
            row?.id
          );
        }).pipe(
          Effect.mapError(() => Password.PasswordUnavailable.make({})),
          Effect.withSpan("Users.provision")
        ),
    };
  })
);

/** What a Session carries: the User's display name. */
const SessionClaimsLive = Layer.effect(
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

/** Node's crypto, password hashing (Argon2id) bounded by one admission queue. */
export const CryptoLive = Layer.merge(
  NodeCrypto.layer,
  Password.KdfAdmission.layer()
);

/**
 * At least PASSWORD_MIN_LENGTH characters; no check against compromised
 * passwords, as agreed for this app.
 */
const NewPasswordLive = Password.NewPasswordCheck.layer({
  ...Password.defaultPasswordPolicy,
  minimumCodePoints: PASSWORD_MIN_LENGTH,
}).pipe(
  Layer.provideMerge(
    Layer.succeed(Password.CompromisedPasswords, {
      check: () => Effect.succeed({ _tag: "Allowed" as const }),
    })
  )
);

/**
 * What yielded needs for actions we do not offer yet: changing a password is
 * never authorized, and a password reset email is never sent.
 */
const NotOfferedLive = Layer.mergeAll(
  Layer.succeed(Password.PasswordActionEvidence, {
    verify: () => Effect.fail(Password.PasswordUnavailable.make({})),
  }),
  Layer.succeed(EmailDelivery.EmailDelivery, {
    send: () => Effect.fail(EmailDelivery.EmailNotAccepted.make({})),
  }),
  // The key reset codes would be signed with: random, since none is issued.
  Layer.unwrap(
    SecureRandom.SecureRandom.pipe(
      Effect.flatMap((random) => random.randomBytes(PROOF_KEY_BYTES)),
      Effect.map((bytes) =>
        Proofs.ProofKeys.layer({
          activeKeyId: "unused",
          keys: [{ id: "unused", material: Redacted.make(Base64Url.encode(bytes)) }],
        })
      )
    )
  )
);

const StorageLive = Persistence.layer.pipe(
  Layer.provide(ProvisioningLive),
  Layer.provideMerge(Persistence.Config.layer(storage))
);

/** yielded's Auth service on the SqlClient in context. */
export const AuthLive = AppAuth.layer.pipe(
  Layer.provide([SessionClaimsLive, NewPasswordLive]),
  Layer.provide(NotOfferedLive),
  Layer.provide(StorageLive),
  Layer.provideMerge(Password.PasswordHashing.layer()),
  Layer.provide(CryptoLive)
);

/** The HTTP boundary of yielded: its routes, cookies, Origin and CSRF checks. */
export const AuthHttp = AppUrl.pipe(
  Effect.map((appUrl) =>
    Http.make(AppAuth, {
      cookie: {
        secure: !(appUrl.protocol === "http:" && isLoopback(appUrl.hostname)),
      },
      origin: appUrl.origin,
    })
  )
);

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const isLoopback = (hostname: string): boolean => LOOPBACK_HOSTS.has(hostname);
