import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { PrivacyPage } from "#/modules/legal/privacy-page.tsx";

/** The Politique de confidentialité, reached signed in or out: no guard. */
export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({ meta: [{ title: pageTitle(m.privacy_title()) }] }),
});
