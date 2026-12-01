import { Layer } from "effect";

import { FeatureFlagsHandlers } from "#/modules/feature-flags/lib/handlers.ts";
import { FeatureFlags } from "#/modules/feature-flags/lib/service.ts";

/**
 * The feature-flags endpoints of the `Api`. Requires the database and
 * `AuthenticatedLive`. Nothing outside this module imports its `lib/`.
 */
export const FeatureFlagsModule = FeatureFlagsHandlers.pipe(
  Layer.provide(FeatureFlags.layer)
);

/**
 * For another module that checks a flag on the server:
 * `(yield* FeatureFlags).isEnabled("christmas-theme")`, with `FeatureFlags.layer`
 * provided to its handlers.
 */
export { FeatureFlags } from "#/modules/feature-flags/lib/service.ts";

/** Turns every Release flag on; `pnpm db:seed` runs it. */
export { seedReleaseFlags } from "#/modules/feature-flags/lib/seed.ts";
