import { createFileRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import { m } from "@zenvie/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { PublicLayout } from "#/modules/auth/public-layout.tsx";
import { RedirectSearch, stripRedirectHome } from "#/modules/auth/redirect.ts";
import { assertTourOn } from "#/modules/tour/guard.ts";
import { TourPage } from "#/modules/tour/tour-page.tsx";

const WelcomeRoute = () => (
  <PublicLayout fill framed={false} legalLinks={false} width="screen">
    <TourPage {...Route.useSearch()} />
  </PublicLayout>
);

/**
 * The Tour, where a Sign-up lands while the tour flag is on; then `redirect`.
 * Out of the app's layout (`_app`), as Sign-up is: its navigation would lead
 * away mid-Tour. A 404 while the flag is off.
 */
export const Route = createFileRoute("/_authenticated/welcome")({
  validateSearch: Schema.toStandardSchemaV1(RedirectSearch),
  search: { middlewares: [stripRedirectHome] },
  beforeLoad: ({ context: { featureFlags } }) => {
    assertTourOn(featureFlags);
  },
  component: WelcomeRoute,
  head: () => ({ meta: [{ title: pageTitle(m.tour_title()) }] }),
});
