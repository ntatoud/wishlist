import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

import { HealthStatus } from "#/system/health-status.ts";
import { WakingReport } from "#/system/waking-report.ts";

export class SystemApi extends HttpApiGroup.make("system", {
  topLevel: true,
}).add(
  HttpApiEndpoint.get("health", "/health", {
    success: HealthStatus,
  }).annotateMerge(
    OpenApi.annotations({
      description:
        "Whether the server is up, and for how long. Needs no Session.",
    })
  ),
  HttpApiEndpoint.post("wakingReport", "/waking-reports", {
    payload: WakingReport,
  }).annotateMerge(
    OpenApi.annotations({
      description:
        "How a waking page ended, sent by the page itself as it reloads: logged, as a warning when the service worker never told it its page had answered. Needs no Session.",
    })
  )
) {}
