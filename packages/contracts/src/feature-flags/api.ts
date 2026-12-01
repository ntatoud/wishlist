import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import {
  FeatureFlag,
  FeatureFlagStates,
  SetFeatureFlag,
} from "#/feature-flags/feature-flag.ts";

export class FeatureFlagsApi extends HttpApiGroup.make("featureFlags")
  .add(
    HttpApiEndpoint.get("list", "/feature-flags", {
      success: FeatureFlagStates,
    }).annotateMerge(
      OpenApi.annotations({
        description:
          "Whether each Feature flag is on. Needs no Session: a page a visitor reaches may depend on a flag.",
      })
    )
  )
  .add(
    HttpApiEndpoint.put("set", "/feature-flags/:name", {
      params: { name: FeatureFlag },
      payload: SetFeatureFlag,
      success: FeatureFlagStates,
    })
      .annotate(RequiredPermission, "feature-flags:update")
      .middleware(Authenticated)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Turns a Feature flag on or off, for every User at once, and answers every flag. 400 for a name no flag has.",
        })
      )
  )
  .annotateMerge(
    OpenApi.annotations({
      description:
        "Feature flags: parts of the app an Admin turns on or off without a deploy.",
    })
  ) {}
