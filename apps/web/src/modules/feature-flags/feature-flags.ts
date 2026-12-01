import { queryOptions } from "@tanstack/react-query";
import type {
  QueryClient,
  QueryExecuteOptions,
  QueryKey,
} from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import { ALL_FLAGS_OFF } from "@wishlist/contracts/feature-flags/feature-flag";
import type { FeatureFlagStates } from "@wishlist/contracts/feature-flags/feature-flag";

import { callApiInProcess } from "#/lib/in-process-api.ts";

/** Whether each Feature flag is on, read through the API on the server. */
const getFeatureFlags = createServerFn({ method: "GET" }).handler(
  async (): Promise<typeof FeatureFlagStates.Type> =>
    await callApiInProcess((api) => api.featureFlags.list())
);

/** The Feature flags, a minute fresh in the browser (ADR 0008). */
export const featureFlagsQueryOptions = queryOptions({
  queryFn: async () => await getFeatureFlags(),
  queryKey: ["featureFlags"],
  staleTime: 60_000,
});

/**
 * The data of `options` without waiting on a read: the cached data, read
 * again in the background once stale; `fallback` when the read fails, which
 * the next call tries again. It waits only when nothing is cached.
 */
export const readWithoutWaiting = async <T, Key extends QueryKey>(
  queryClient: QueryClient,
  options: QueryExecuteOptions<T, Error, T, T, Key>,
  fallback: T
): Promise<T> => {
  // A failed read in the background leaves the cached data as it is.
  queryClient.query(options).catch(() => null);

  try {
    return await queryClient.query({ ...options, staleTime: "static" });
  } catch {
    return fallback;
  }
};

/**
 * The Feature flags for the router context (`featureFlags`), read by the root
 * route's `beforeLoad`. The server reads them for every page it renders; a
 * navigation never waits on them, and an Admin's change reaches an open page
 * at a later navigation. A failed read turns every flag off rather than
 * failing the page.
 */
export const loadFeatureFlags = async (
  queryClient: QueryClient
): Promise<typeof FeatureFlagStates.Type> =>
  await readWithoutWaiting(
    queryClient,
    featureFlagsQueryOptions,
    ALL_FLAGS_OFF
  );
