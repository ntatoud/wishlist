import { getRouteApi } from "@tanstack/react-router";

import { SignInForm } from "#/modules/auth/sign-in-form.tsx";
import { SwitchPageLink } from "#/modules/auth/switch-page-link.tsx";

const route = getRouteApi("/_public/sign-in");

/**
 * Sign-in: a User signs in with their email and password, and lands on the
 * `redirect` path, which the route has already made safe.
 */
export const SignInPage = () => {
  const { redirect } = route.useSearch();

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Sign in
        </h1>
        <p className="text-muted-foreground">Sign in to your wishlists.</p>
      </header>
      <SignInForm redirect={redirect} />
      <SwitchPageLink prompt="No account yet?" to="/sign-up">
        Sign up
      </SwitchPageLink>
    </>
  );
};
