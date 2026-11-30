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
      title="Sign up"
      description="Sign up to start a wishlist."
    />
    <SignUpForm />
    <SwitchPageLink prompt="Already have an account?" to="/sign-in">
      Sign in
    </SwitchPageLink>
    {import.meta.env.DEV ? <DevSignIn /> : null}
  </>
);
