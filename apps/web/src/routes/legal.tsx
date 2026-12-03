import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { LegalPage } from "#/modules/legal/legal-page.tsx";

/** The Mentions légales, reached signed in or out: no guard. */
export const Route = createFileRoute("/legal")({
  component: LegalPage,
  head: () => ({ meta: [{ title: pageTitle(m.legal_title()) }] }),
});
