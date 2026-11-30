import { Clock, Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "../api/index.ts";
import { HealthStatus } from "./lib/health-status.ts";

export const SystemHandlers = HttpApiBuilder.group(
  Api,
  "system",
  Effect.fn(function* SystemHandlers(handlers) {
    const startedAt = yield* Clock.currentTimeMillis;

    return handlers.handleAll({
      health: Effect.fn("SystemHandlers.health")(function* health() {
        const now = yield* Clock.currentTimeMillis;

        return HealthStatus.make({ status: "ok", uptimeMs: now - startedAt });
      }),
    });
  })
);
