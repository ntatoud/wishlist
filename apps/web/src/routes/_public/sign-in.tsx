import { createFileRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import { SignInPage } from "#/modules/auth/sign-in-page.tsx";

const isString = Schema.is(Schema.String);

interface SignInSearch {
  readonly redirect?: string | undefined;
}

export const Route = createFileRoute("/_public/sign-in")({
  // Where to go once signed in. Anything but a string is dropped, not an
  // error: `redirectAfterSignIn` then sends the User to `/`.
  validateSearch: (search: { readonly redirect?: unknown }): SignInSearch => ({
    redirect: isString(search.redirect) ? search.redirect : undefined,
  }),
  component: SignInPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in · Wishlist" }] }),
});
