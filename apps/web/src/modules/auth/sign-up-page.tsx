import { getRouteApi } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { DevSignIn, DEV_SIGN_IN_OFFERED } from "#/modules/auth/dev-sign-in.tsx";
import { PrivacyNotice } from "#/modules/auth/privacy-notice.tsx";
import { PublicPageHeader } from "#/modules/auth/public-page-header.tsx";
import { SignUpForm } from "#/modules/auth/sign-up-form.tsx";
import { SwitchPageLink } from "#/modules/auth/switch-page-link.tsx";

const route = getRouteApi("/_public/sign-up");

/**
 * Sign-up: a visitor becomes a User, signed in, and lands on `redirect`. In
 * development, Dev sign-in offers the seeded Users below the form.
 */
export const SignUpPage = () => {
  const { redirect } = route.useSearch();

  return (
    <>
      <PublicPageHeader
        title={m.auth_sign_up_title()}
        description={m.auth_sign_up_description()}
      />
      <SignUpForm redirect={redirect} />
      <SwitchPageLink
        prompt={m.auth_sign_in_prompt()}
        redirect={redirect}
        to="/sign-in"
      >
        {m.auth_sign_in_link()}
      </SwitchPageLink>
      {/* Under Sign in, which stays next to the button it answers. */}
      <PrivacyNotice />
      {DEV_SIGN_IN_OFFERED && <DevSignIn redirect={redirect} />}
    </>
  );
};
