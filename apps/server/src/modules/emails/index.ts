/**
 * Emails the server sends. `Emails` sends them; the host provides
 * `Emails.layer`, the tests a fake that records them. Nothing outside this
 * module imports its `lib/`.
 */
export { Emails } from "#/modules/emails/lib/service.ts";

export { EmailNotSent } from "#/modules/emails/lib/email.ts";

export type { Email } from "#/modules/emails/lib/email.ts";

export { requestLanguage } from "#/modules/emails/lib/language.ts";

export { welcomeEmail } from "#/modules/emails/lib/welcome.ts";

export type { WelcomeRecipient } from "#/modules/emails/lib/welcome.ts";
