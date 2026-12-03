import { Link } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

const linkClassName =
  "hover:text-foreground underline-offset-4 hover:underline";

/**
 * "Mentions légales · Confidentialité", small and muted: under the pages with
 * no app around them, and at the bottom of the Account page. Never in the
 * signed-in tab bar or top bar.
 */
export const LegalLinks = () => (
  <nav
    aria-label={m.legal_links_label()}
    className="text-muted-foreground flex items-center text-xs whitespace-pre"
  >
    <Link className={linkClassName} to="/legal">
      {m.legal_title()}
    </Link>
    <span aria-hidden>{" · "}</span>
    <Link className={linkClassName} to="/privacy">
      {m.legal_links_privacy()}
    </Link>
  </nav>
);
