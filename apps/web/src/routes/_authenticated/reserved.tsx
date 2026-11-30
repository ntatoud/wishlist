import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { ReservedPage } from "#/modules/reserved/reserved-page.tsx";

export const Route = createFileRoute("/_authenticated/reserved")({
  component: ReservedPage,
  head: () => ({ meta: [{ title: pageTitle(m.reserved_title()) }] }),
});
