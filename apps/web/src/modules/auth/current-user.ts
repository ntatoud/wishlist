import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Effect } from "effect";

import type { User } from "@wishlist/contracts/auth/current-user";

import { callApiInProcess } from "#/lib/in-process-api.ts";

/**
 * The User of the incoming request's Session, or `null` without one. Runs on
 * the server, during server rendering as on a client navigation: it calls
 * `api.me.get` with the request's cookies through the typed client of `Api`,
 * served in process, so the Session is verified by the API itself.
 */
const getCurrentUser = createServerFn({ method: "GET" }).handler(
  async (): Promise<typeof User.Type | null> =>
    await callApiInProcess((api) =>
      api.me
        .get()
        .pipe(Effect.catchTag("SignedOut", () => Effect.succeed(null)))
    )
);

/**
 * The current User, read once per router: the root route's `beforeLoad` puts
 * it in the router context as `currentUser`. Kept for good: no component
 * observes it, so the default `gcTime` would drop it five minutes after the
 * read, and the next navigation would wait on the server to read it again.
 */
export const currentUserQueryOptions = queryOptions({
  gcTime: Number.POSITIVE_INFINITY,
  queryFn: async () => await getCurrentUser(),
  queryKey: ["currentUser"],
});

/**
 * After a Sign-in, a Sign-up or a Sign-out: drops every query of the User before, the
 * current User included, then goes to `href`, which reads the new one, or none.
 * It replaces the page it leaves: going back to a Sign-in page signed in, or to
 * a signed-in page signed out, only redirects forward again.
 */
export const useSwitchUser = (): ((href: string) => Promise<void>) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async (href) => {
    queryClient.removeQueries();
    await navigate({ href, replace: true });
  };
};

/**
 * After a change to the signed-in User: puts `user` in the query cache, then
 * runs the routes again, so the router context, and every screen that shows
 * the User, reads the new one.
 */
export const useUpdateCurrentUser = (): ((
  user: typeof User.Type
) => Promise<void>) => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return async (user) => {
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user);
    await router.invalidate();
  };
};
