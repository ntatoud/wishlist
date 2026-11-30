import { HttpRouter } from "effect/http";

import { AppLayer } from "./app.ts";

// Built once per process; the host (apps/web `/api/$`) forwards every request.
export const { handler, dispose } = HttpRouter.toWebHandler(AppLayer);
