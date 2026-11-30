import { Layer } from "effect";
import { HttpServer } from "effect/http";
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api";

import { Api } from "./packages/api/index.ts";
import { SystemHandlers } from "./packages/system/handlers.ts";

const ApiRoutes = HttpApiBuilder.layer(Api, {
  openapiPath: "/api/openapi.json",
}).pipe(Layer.provide(SystemHandlers));

const DocsRoute = HttpApiScalar.layerCdn(Api, { path: "/api/docs" });

export const AppLayer = Layer.mergeAll(ApiRoutes, DocsRoute).pipe(
  Layer.provide(HttpServer.layerServices)
);
