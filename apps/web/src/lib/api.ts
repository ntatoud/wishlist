import { Api } from "@wishlist/contracts/api";
import { makeHttpApiProcedures } from "@wishlist/effect-query/http-api-procedures";
import { Context, Effect, Layer, ManagedRuntime } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";

class ApiClient extends Context.Service<
  ApiClient,
  HttpApiClient.ForApi<typeof Api>
>()("@wishlist/web/ApiClient") {
  // No base URL: the browser resolves the contract's /api paths on the page's
  // origin, where the web app serves the API.
  static readonly layer = Layer.effect(ApiClient, HttpApiClient.make(Api)).pipe(
    Layer.provide(FetchHttpClient.layer)
  );
}

/**
 * TanStack Query options for every endpoint of `Api`, e.g.
 * `useQuery(api.placeholders.list.queryOptions())`. A failed call rejects with
 * the endpoint's typed error.
 */
export const api = makeHttpApiProcedures(Api, {
  client: Effect.service(ApiClient),
  runtime: ManagedRuntime.make(ApiClient.layer),
});
