import { HttpApi, OpenApi } from "effect/http-api";

import { PlaceholdersApi } from "./modules/placeholders/placeholders-api.ts";
import { SystemApi } from "./modules/system/system-api.ts";

// Shared contract: import it from clients to derive a typed HttpApiClient
// without pulling in server code.
export class Api extends HttpApi.make("wishlist")
  .add(SystemApi)
  .add(PlaceholdersApi)
  .prefix("/api")
  .annotateMerge(OpenApi.annotations({ title: "Wishlist API" })) {}
