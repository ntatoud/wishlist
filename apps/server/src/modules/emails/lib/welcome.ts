import { m } from "@zenvie/i18n/messages";
import type { Locale } from "@zenvie/i18n/runtime";

import type { Email } from "#/modules/emails/lib/email.ts";

/** Who a Welcome email goes to, and the names it greets them by. */
export interface WelcomeRecipient {
  readonly email: string;
  readonly displayName: string;
  readonly handle: string;
}

/** The Welcome email a User receives once Sign-up created them. */
export const welcomeEmail = (
  user: WelcomeRecipient,
  appUrl: URL,
  language: Locale
): Email => ({
  subject: m.email_welcome_subject({}, { locale: language }),
  text: m.email_welcome_text(
    { appUrl: appUrl.href, displayName: user.displayName, handle: user.handle },
    { locale: language }
  ),
  to: user.email,
});
