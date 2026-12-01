import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import type { FeatureFlagStates } from "@wishlist/contracts/feature-flags/feature-flag";

import { callApiInProcess } from "#/lib/in-process-api.ts";

/** Whether each Feature flag is on, read through the API on the server. */
const getFeatureFlags = createServerFn({ method: "GET" }).handler(
  async (): Promise<typeof FeatureFlagStates.Type> =>
    await callApiInProcess((api) => api.featureFlags.list())
);

/**
 * The Feature flags. The root route's `beforeLoad` puts them in the router
 * context as `featureFlags`: the server reads them on every page it renders,
 * and the browser again on a navigation once they are a minute old, so an
 * Admin's change reaches an open page without a reload (ADR 0008).
 */
export const featureFlagsQueryOptions = queryOptions({
  queryFn: async () => await getFeatureFlags(),
  queryKey: ["featureFlags"],
  staleTime: 60_000,
});
