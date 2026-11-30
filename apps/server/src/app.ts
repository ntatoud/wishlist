import { Layer } from "effect";
import { HttpServer } from "effect/http";
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api";

import { Api } from "./api/api.ts";
import { PlaceholdersHandlers } from "./handlers/placeholders.ts";
import { SystemHandlers } from "./handlers/system.ts";
import { Placeholders } from "./repositories/placeholders.ts";

const ApiRoutes = HttpApiBuilder.layer(Api, {
  openapiPath: "/api/openapi.json",
}).pipe(
  Layer.provide([SystemHandlers, PlaceholdersHandlers]),
  Layer.provide(Placeholders.layer)
);

const DocsRoute = HttpApiScalar.layerCdn(Api, { path: "/api/docs" });

// Needs a SqlClient: `handler.ts` provides Postgres, the tests PGlite.
export const AppLayer = Layer.mergeAll(ApiRoutes, DocsRoute).pipe(
  Layer.provide(HttpServer.layerServices)
);
