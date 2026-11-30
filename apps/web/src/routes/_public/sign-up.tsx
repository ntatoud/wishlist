import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { SignUpPage } from "#/modules/auth/sign-up-page.tsx";

export const Route = createFileRoute("/_public/sign-up")({
  component: SignUpPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: m.auth_sign_up_document_title() }] }),
});
