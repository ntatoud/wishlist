import { Api } from "@wishlist/contracts/api";
import { Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";

type ApiClient = HttpApiClient.ForApi<typeof Api>;

/**
 * Calls the API from the browser with the typed client derived from `Api`.
 * Rejects with the call's error, so a route's error boundary shows it.
 */
export const callApi = async <A, E>(
  call: (client: ApiClient) => Effect.Effect<A, E>
): Promise<A> =>
  await Effect.runPromise(
    HttpApiClient.make(Api, { baseUrl: window.location.origin }).pipe(
      Effect.flatMap(call),
      Effect.provide(FetchHttpClient.layer)
    )
  );
