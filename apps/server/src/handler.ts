import { Layer } from "effect";
import { HttpRouter } from "effect/http";

import { AppLayer } from "#/app.ts";
import { assertEnv } from "#/env.ts";
import { Database } from "#/modules/database/index.ts";
import { lazyWebHandler } from "#/web-handler.ts";

assertEnv();

// Built on the first request: connects to DATABASE_URL and runs the pending
// migrations; a build that failed is tried again on the next request. The
// host (apps/web `/api/$`) forwards every request.
export const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(AppLayer.pipe(Layer.provide(Database)))
);
