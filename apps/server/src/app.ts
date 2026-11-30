import { Layer } from "effect";
import { HttpServer } from "effect/http";
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";

import {
  AuthenticatedLive,
  AuthModule,
  withAuth,
} from "#/modules/auth/index.ts";
import { PlaceholdersModule } from "#/modules/placeholders/index.ts";
import { SystemModule } from "#/modules/system/index.ts";
import { UsersModule } from "#/modules/users/index.ts";
import { WishlistsModule } from "#/modules/wishlists/index.ts";

const ApiRoutes = HttpApiBuilder.layer(Api, {
  openapiPath: "/api/openapi.json",
}).pipe(
  Layer.provide([
    SystemModule,
    PlaceholdersModule,
    WishlistsModule,
    AuthModule,
    UsersModule,
  ]),
  // The middleware of every endpoint only a signed-in User reaches.
  Layer.provide(AuthenticatedLive),
  withAuth
);

const DocsRoute = HttpApiScalar.layerCdn(Api, { path: "/api/docs" });

// Needs a SqlClient: `handler.ts` provides Postgres, the tests PGlite. Reads
// `Env` (APP_URL).
export const AppLayer = Layer.mergeAll(ApiRoutes, DocsRoute).pipe(
  Layer.provide(HttpServer.layerServices)
);
