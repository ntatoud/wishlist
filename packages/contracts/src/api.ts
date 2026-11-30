import { AuthContract } from "@yielded/auth";
import { HttpApi, OpenApi } from "effect/http-api";

import { AccountApi } from "#/auth/api.ts";
import { AuthApi } from "#/auth/auth.ts";
import { PlaceholdersApi } from "#/placeholders/api.ts";
import { SystemApi } from "#/system/api.ts";

// The contract of the whole API: the server implements it, clients derive a
// typed HttpApiClient from it. It imports only `effect` and yielded's
// browser-safe contracts, never server code.
export class Api extends HttpApi.make("wishlist")
  .add(SystemApi)
  .add(PlaceholdersApi)
  .add(AccountApi)
  .prefix("/api")
  // After the prefix: yielded checks its routes against the contract, whose
  // basePath already holds `/api`.
  .add(AuthContract.httpGroup(AuthApi))
  .annotateMerge(OpenApi.annotations({ title: "Wishlist API" })) {}
