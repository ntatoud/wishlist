import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { adminPageTitle } from "#/modules/admin/admin-page-title.ts";
import { FeatureFlagsPage } from "#/modules/admin/feature-flags-page.tsx";

export const Route = createFileRoute("/_authenticated/admin/feature-flags")({
  component: FeatureFlagsPage,
  head: ({ match }) => ({
    meta: [
      { title: adminPageTitle(match.context, m.admin_feature_flags_title()) },
    ],
  }),
  staticData: { requiredPermission: "feature-flags:update" },
});
