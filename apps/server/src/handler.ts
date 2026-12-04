import { Layer } from "effect";
import { HttpRouter } from "effect/http";

import { AppLayer } from "#/app.ts";
import { assertEnv } from "#/env.ts";
import { Database } from "#/modules/database/index.ts";
import { Emails } from "#/modules/emails/index.ts";
import { lazyWebHandler } from "#/web-handler.ts";

assertEnv();

// Built on the first request, which opens the first connection to DATABASE_URL;
// a build that failed is tried again on the next request. It runs no migration:
// the build does, before the server ships (ADR 0014). The host (apps/web
// `/api/$`) forwards every request.
export const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([Database, Emails.layer]))
  )
);
