import { HttpApi, OpenApi } from "effect/http-api";

import { PlaceholdersApi } from "#/placeholders/placeholders-api.ts";
import { SystemApi } from "#/system/system-api.ts";

// The contract of the whole API: the server implements it, clients derive a
// typed HttpApiClient from it. It imports only `effect`, never server code.
export class Api extends HttpApi.make("wishlist")
  .add(SystemApi)
  .add(PlaceholdersApi)
  .prefix("/api")
  .annotateMerge(OpenApi.annotations({ title: "Wishlist API" })) {}
