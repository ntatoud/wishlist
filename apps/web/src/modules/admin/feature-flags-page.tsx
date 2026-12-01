import { m } from "@wishlist/i18n/messages";

import { FeatureFlagsList } from "#/modules/admin/feature-flags-list.tsx";
import { PageHeader } from "#/modules/app/page-header.tsx";

/** Admin → Feature flags: each flag, on or off, through `/api/feature-flags`. */
export const FeatureFlagsPage = () => (
  <div className="flex flex-col gap-6">
    <div className="flex flex-col gap-2">
      <PageHeader title={m.admin_feature_flags_title()} />
      <p className="text-muted-foreground">
        {m.admin_feature_flags_description()}
      </p>
    </div>
    <FeatureFlagsList />
  </div>
);
