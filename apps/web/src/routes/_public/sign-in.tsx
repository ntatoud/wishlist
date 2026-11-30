import { createFileRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import { SignInSearch } from "#/modules/auth/redirect.ts";
import { SignInPage } from "#/modules/auth/sign-in-page.tsx";

export const Route = createFileRoute("/_public/sign-in")({
  // Where to go once signed in, decoded here so the page only sees a path of
  // the app.
  validateSearch: Schema.toStandardSchemaV1(SignInSearch),
  component: SignInPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in · Wishlist" }] }),
});
