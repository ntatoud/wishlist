import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Effect } from "effect";

import type { User } from "@wishlist/contracts/auth/current-user";

import { callApiInProcess } from "#/lib/in-process-api.ts";

/**
 * The User of the incoming request's Session, or `null` without one. Runs on
 * the server, during server rendering as on a client navigation: it calls
 * `api.auth.me` with the request's cookies through the typed client of `Api`,
 * served in process, so the Session is verified by the API itself.
 */
const getCurrentUser = createServerFn({ method: "GET" }).handler(
  async (): Promise<typeof User.Type | null> =>
    await callApiInProcess((api) =>
      api.auth
        .me()
        .pipe(Effect.catchTag("SignedOut", () => Effect.succeed(null)))
    )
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
 * current User included, then goes to `href`, which reads the new one, or none.
 */
export const useSwitchUser = (): ((href: string) => Promise<void>) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async (href) => {
    queryClient.removeQueries();
    await navigate({ href });
  };
};
