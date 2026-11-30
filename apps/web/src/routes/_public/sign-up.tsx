import { createFileRoute } from "@tanstack/react-router";

import { SignUpPage } from "#/modules/auth/sign-up-page.tsx";

export const Route = createFileRoute("/_public/sign-up")({
  component: SignUpPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
  head: () => ({ meta: [{ title: "Sign up · Wishlist" }] }),
});
