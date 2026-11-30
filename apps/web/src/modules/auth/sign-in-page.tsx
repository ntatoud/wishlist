import { getRouteApi } from "@tanstack/react-router";

import { DevSignIn } from "#/modules/auth/dev-sign-in.tsx";
import { PublicPageHeader } from "#/modules/auth/public-page-header.tsx";
import { SignInForm } from "#/modules/auth/sign-in-form.tsx";
import { SwitchPageLink } from "#/modules/auth/switch-page-link.tsx";

const route = getRouteApi("/_public/sign-in");

export const SignInPage = () => {
  const { redirect } = route.useSearch();

  return (
    <>
      <PublicPageHeader
        title="Sign in"
        description="Sign in to your wishlists."
      />
      <SignInForm redirect={redirect} />
      <SwitchPageLink prompt="No account yet?" to="/sign-up">
        Sign up
      </SwitchPageLink>
      {import.meta.env.DEV ? <DevSignIn redirect={redirect} /> : null}
    </>
  );
};
