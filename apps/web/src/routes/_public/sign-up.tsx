import { createFileRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import { m } from "@wishlist/i18n/messages";

import { RedirectSearch, stripRedirectHome } from "#/modules/auth/redirect.ts";
import { SignUpPage } from "#/modules/auth/sign-up-page.tsx";

export const Route = createFileRoute("/_public/sign-up")({
  validateSearch: Schema.toStandardSchemaV1(RedirectSearch),
  search: { middlewares: [stripRedirectHome] },
  component: SignUpPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: m.auth_sign_up_document_title() }] }),
});
