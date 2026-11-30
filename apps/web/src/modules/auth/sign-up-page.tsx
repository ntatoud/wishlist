import { Link } from "@tanstack/react-router";

import { SignUpForm } from "#/modules/auth/sign-up-form.tsx";

/** Sign-up: a visitor becomes a User, signed in, and lands on `/`. */
export const SignUpPage = () => (
  <>
    <header className="flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Sign up
      </h1>
      <p className="text-muted-foreground">Sign up to start a wishlist.</p>
    </header>
    <SignUpForm />
    <p className="text-muted-foreground text-sm">
      Already have an account?{" "}
      <Link
        className="text-foreground underline underline-offset-4"
        to="/sign-in"
      >
        Sign in
      </Link>
    </p>
  </>
);
