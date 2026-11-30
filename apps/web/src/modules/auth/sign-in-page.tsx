import { getRouteApi, Link } from "@tanstack/react-router";

import { SignInForm } from "#/modules/auth/sign-in-form.tsx";

const route = getRouteApi("/_public/sign-in");

/**
 * Sign-in: a User signs in with their email and password, and lands on the
 * `redirect` path, or on `/`.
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
      <p className="text-muted-foreground text-sm">
        No account yet?{" "}
        <Link
          className="text-foreground underline underline-offset-4"
          to="/sign-up"
        >
          Sign up
        </Link>
      </p>
    </>
  );
};
