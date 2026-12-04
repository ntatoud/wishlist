import { Context, Effect, Layer, Option } from "effect";

import { Smtp } from "#/env.ts";
import type { Email, EmailNotSent } from "#/modules/emails/lib/email.ts";
import { makeSmtpSend } from "#/modules/emails/lib/smtp.ts";

/**
 * Sends emails. Over SMTP (`Smtp` of `Env`) where it is configured: Mailpit
 * locally, the real server in production. Elsewhere, a Deploy Preview first,
 * each email is only logged, so a preview never emails a real address.
 */
export class Emails extends Context.Service<
  Emails,
  { readonly send: (email: Email) => Effect.Effect<void, EmailNotSent> }
>()("@zenvie/server/emails/Emails") {
  static readonly layer = Layer.effect(
    Emails,
    Effect.gen(function* layer() {
      const send = Option.match(yield* Smtp, {
        onNone: () => (email: Email) => Effect.logInfo("Email not sent", email),
        onSome: makeSmtpSend,
      });

      return Emails.of({ send });
    })
  );
}
