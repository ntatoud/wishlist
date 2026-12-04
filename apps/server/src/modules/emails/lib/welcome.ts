import { Effect } from "effect";

import type { Locale } from "@zenvie/i18n/runtime";

import { EmailNotSent } from "#/modules/emails/lib/email.ts";
import type { Email } from "#/modules/emails/lib/email.ts";

/** Who a Welcome email goes to, and the names it greets them by. */
interface WelcomeRecipient {
  readonly email: string;
  readonly displayName: string;
  readonly handle: string;
}

/**
 * The Welcome email a User receives once Sign-up created them, rendered by
 * `@zenvie/emails`. One it fails to render is one not sent.
 */
export const welcomeEmail = (
  user: WelcomeRecipient,
  appUrl: URL,
  language: Locale
): Effect.Effect<Email, EmailNotSent> =>
  Effect.tryPromise({
    catch: (cause) => new EmailNotSent({ cause }),
    try: async () => {
      // Imported on send: the component is `.tsx`, which Node's type
      // stripping cannot load, and the scripts Node runs as is (the seed, the
      // Deploy Preview's reset) import this module but send no email.
      const { renderWelcomeEmail } = await import("@zenvie/emails/welcome");

      return {
        ...(await renderWelcomeEmail(
          {
            appUrl: appUrl.href,
            displayName: user.displayName,
            handle: user.handle,
          },
          language
        )),
        to: user.email,
      };
    },
  }).pipe(Effect.withSpan("Emails.renderWelcome"));
