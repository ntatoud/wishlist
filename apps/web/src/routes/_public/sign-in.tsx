import { createFileRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import { redirectAfterSignIn } from "#/modules/auth/redirect.ts";
import { SignInPage } from "#/modules/auth/sign-in-page.tsx";

const isString = Schema.is(Schema.String);

interface SignInSearch {
  readonly redirect: string;
}

export const Route = createFileRoute("/_public/sign-in")({
  // Where to go once signed in, checked here so the page only sees a path of
  // the app. Anything else, a non-string included, becomes `/`, not an error.
  validateSearch: (search: { readonly redirect?: unknown }): SignInSearch => ({
    redirect: redirectAfterSignIn(
      isString(search.redirect) ? search.redirect : undefined
    ),
  }),
  component: SignInPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in · Wishlist" }] }),
});
