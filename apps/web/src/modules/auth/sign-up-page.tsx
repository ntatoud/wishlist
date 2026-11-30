import { m } from "@wishlist/i18n/messages";

import { DevSignIn } from "#/modules/auth/dev-sign-in.tsx";
import { PublicPageHeader } from "#/modules/auth/public-page-header.tsx";
import { SignUpForm } from "#/modules/auth/sign-up-form.tsx";
import { SwitchPageLink } from "#/modules/auth/switch-page-link.tsx";

/**
 * Sign-up: a visitor becomes a User, signed in, and lands on `/`. In
 * development, Dev sign-in offers the seeded Users below the form.
 */
export const SignUpPage = () => (
  <>
    <PublicPageHeader
      title={m.auth_sign_up_title()}
      description={m.auth_sign_up_description()}
    />
    <SignUpForm />
    <SwitchPageLink prompt={m.auth_sign_in_prompt()} to="/sign-in">
      {m.auth_sign_in_link()}
    </SwitchPageLink>
    {import.meta.env.DEV ? <DevSignIn /> : null}
  </>
);
