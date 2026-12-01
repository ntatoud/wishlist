import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";

import { FeatureFlags } from "#/modules/feature-flags/lib/service.ts";

export const FeatureFlagsHandlers = HttpApiBuilder.group(
  Api,
  "featureFlags",
  Effect.fn(function* FeatureFlagsHandlers(handlers) {
    const flags = yield* FeatureFlags;

    return handlers.handleAll({
      list: () => flags.all,
      set: ({ params, payload }) => flags.set(params.name, payload.enabled),
    });
  })
);
