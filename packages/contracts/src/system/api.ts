import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

import { HealthStatus } from "#/system/health-status.ts";

export class SystemApi extends HttpApiGroup.make("system", {
  topLevel: true,
}).add(HttpApiEndpoint.get("health", "/health", { success: HealthStatus })) {}
