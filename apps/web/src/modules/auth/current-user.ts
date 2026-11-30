import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { Effect } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { HttpApiClient } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import type { User } from "@wishlist/contracts/auth/current-user";
import { handler } from "@wishlist/server/handler";

/** Every request of the client goes to the API's handler, in process. */
const inProcessFetch: typeof globalThis.fetch = async (input, init) =>
  await handler(new Request(input, init));

/**
 * The User of the incoming request's Session, or `null` without one. Runs on
 * the server, during server rendering as on a client navigation: it calls
 * `api.auth.me` with the request's cookies through the typed client of `Api`,
 * served in process, so the Session is verified by the API itself.
 */
const getCurrentUser = createServerFn({ method: "GET" }).handler(
  async (): Promise<typeof User.Type | null> => {
    const request = getRequest();
    const cookie = request.headers.get("cookie") ?? "";

    return await Effect.runPromise(
      HttpApiClient.make(Api, {
        baseUrl: new URL(request.url).origin,
        transformClient: HttpClient.mapRequest(
          HttpClientRequest.setHeader("cookie", cookie)
        ),
      }).pipe(
        Effect.flatMap((api) => api.auth.me()),
        Effect.catchTag("SignedOut", () => Effect.succeed(null)),
        Effect.provide(FetchHttpClient.layer),
        Effect.provideService(FetchHttpClient.Fetch, inProcessFetch)
      )
    );
  }
);

/**
 * The current User, read once per router: the root route's `beforeLoad` puts
 * it in the router context as `currentUser`.
 */
export const currentUserQueryOptions = queryOptions({
  queryFn: async () => await getCurrentUser(),
  queryKey: ["currentUser"],
});

/**
 * After a Sign-in, a Sign-up or a Sign-out: drops every query of the User before, the
 * current User included, so the next navigation reads the new one, or none.
 */
export const useForgetCurrentUser = (): (() => void) => {
  const queryClient = useQueryClient();

  return () => {
    queryClient.removeQueries();
  };
};
