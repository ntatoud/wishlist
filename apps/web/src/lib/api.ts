import { Context, Effect, Layer, ManagedRuntime } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { HttpApiClient } from "effect/http-api";

import { Api } from "@zenvie/contracts/api";
import { makeHttpApiProcedures } from "@zenvie/effect-query";

const CSRF_HEADER = "x-effect-auth-csrf";
const CSRF_VALUE = "1";

class ApiClient extends Context.Service<
  ApiClient,
  HttpApiClient.ForApi<typeof Api>
>()("@zenvie/web/ApiClient") {
  // No base URL: the browser resolves the contract's /api paths on the page's
  // origin, where the web app serves the API. Every request carries yielded's
  // CSRF header, which its auth checks on mutations.
  static readonly layer = Layer.effect(
    ApiClient,
    HttpApiClient.make(Api, {
      transformClient: HttpClient.mapRequest(
        HttpClientRequest.setHeader(CSRF_HEADER, CSRF_VALUE)
      ),
    })
  ).pipe(Layer.provide(FetchHttpClient.layer));
}

/**
 * TanStack Query options for every endpoint of `Api`, e.g.
 * `useQuery(api.wishlists.list.queryOptions())`, and the call as an Effect,
 * `api.auth.signUp.effect(input)`. A failed call fails with the endpoint's
 * typed error.
 */
export const api = makeHttpApiProcedures(Api, {
  client: Effect.service(ApiClient),
  runtime: ManagedRuntime.make(ApiClient.layer),
});
