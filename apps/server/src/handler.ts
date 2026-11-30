import { Layer } from "effect";
import { HttpRouter } from "effect/http";

import { AppLayer } from "#/app.ts";
import { assertEnv } from "#/env.ts";
import { Database } from "#/modules/database/index.ts";

assertEnv();

// Built once per process, on the first request: connects to DATABASE_URL and
// runs the pending migrations. The host (apps/web `/api/$`) forwards every
// request.
export const { handler, dispose } = HttpRouter.toWebHandler(
  AppLayer.pipe(Layer.provide(Database))
);
