import { createFileRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { RedirectSearch, stripRedirectHome } from "#/modules/auth/redirect.ts";
import { SignInPage } from "#/modules/auth/sign-in-page.tsx";

export const Route = createFileRoute("/_public/sign-in")({
  validateSearch: Schema.toStandardSchemaV1(RedirectSearch),
  search: { middlewares: [stripRedirectHome] },
  component: SignInPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: pageTitle(m.auth_sign_in_title()) }] }),
});
