import { Link } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

const LINK = "{link}";

/**
 * "By creating an account, you accept the privacy policy", the policy linked.
 * One message, so each Language places the link where its sentence needs it.
 * It informs: the contract is the legal basis, so no consent and no checkbox.
 */
export const PrivacyNotice = () => {
  const [before, after] = m
    .auth_sign_up_privacy_notice({ link: LINK })
    .split(LINK);

  return (
    <p className="text-muted-foreground text-sm text-pretty sm:text-xs">
      {before}
      <Link
        className="text-foreground hover:text-primary underline underline-offset-4 transition-colors"
        to="/privacy"
      >
        {m.auth_sign_up_privacy_link()}
      </Link>
      {after}
    </p>
  );
};
