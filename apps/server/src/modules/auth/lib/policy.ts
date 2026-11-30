import { randomBytes } from "node:crypto";

import { EmailDelivery, Password, Proofs } from "@yielded/auth";
import { Effect, Layer, Redacted } from "effect";

import { PASSWORD_MIN_LENGTH } from "@wishlist/contracts/auth/sign-up";

const PROOF_KEY_BYTES = 32;

/**
 * At least PASSWORD_MIN_LENGTH characters; no check against compromised
 * passwords, as agreed for this app.
 */
export const NewPasswordLive = Password.NewPasswordCheck.layer({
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
export const NotOfferedLive = Layer.mergeAll(
  Layer.succeed(Password.PasswordActionEvidence, {
    verify: () => Effect.fail(Password.PasswordUnavailable.make({})),
  }),
  Layer.succeed(EmailDelivery.EmailDelivery, {
    send: () => Effect.fail(EmailDelivery.EmailNotAccepted.make({})),
  }),
  // The key reset codes would be signed with: random, since none is issued.
  Layer.unwrap(
    Effect.sync(() =>
      Proofs.ProofKeys.layer({
        activeKeyId: "unused",
        keys: [
          {
            id: "unused",
            material: Redacted.make(
              randomBytes(PROOF_KEY_BYTES).toString("base64url")
            ),
          },
        ],
      })
    )
  )
);
