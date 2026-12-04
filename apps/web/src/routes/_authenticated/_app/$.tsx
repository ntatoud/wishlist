import { createFileRoute, notFound } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";

/**
 * Any URL no other route matches. Under `_authenticated`, so a visitor goes to
 * `/sign-in` first, and a signed-in User sees the 404 page in the app layout.
 */
export const Route = createFileRoute("/_authenticated/_app/$")({
  loader: () => notFound({ throw: true }),
  head: () => ({ meta: [{ title: pageTitle(m.app_not_found_title()) }] }),
});
