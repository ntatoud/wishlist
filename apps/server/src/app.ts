import { Api } from "@wishlist/contracts/api";
import { Layer } from "effect";
import { HttpServer } from "effect/http";
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api";

import { PlaceholdersModule } from "#/modules/placeholders/index.ts";
import { SystemModule } from "#/modules/system/index.ts";

const ApiRoutes = HttpApiBuilder.layer(Api, {
  openapiPath: "/api/openapi.json",
}).pipe(Layer.provide([SystemModule, PlaceholdersModule]));

const DocsRoute = HttpApiScalar.layerCdn(Api, { path: "/api/docs" });

// Needs a SqlClient: `handler.ts` provides Postgres, the tests PGlite.
export const AppLayer = Layer.mergeAll(ApiRoutes, DocsRoute).pipe(
  Layer.provide(HttpServer.layerServices)
);
