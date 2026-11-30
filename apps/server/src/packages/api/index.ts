import { HttpApi, OpenApi } from "effect/http-api";

import { SystemApi } from "../system/api.ts";

// Shared contract: import it from clients to derive a typed HttpApiClient
// without pulling in server code.
export class Api extends HttpApi.make("wishlist")
  .add(SystemApi)
  .prefix("/api")
  .annotateMerge(OpenApi.annotations({ title: "Wishlist API" })) {}
