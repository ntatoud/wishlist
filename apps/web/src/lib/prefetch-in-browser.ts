import type {
  QueryClient,
  QueryExecuteOptions,
  QueryKey,
} from "@tanstack/react-query";

/**
 * Starts reading `options` in the browser, without holding the navigation
 * back: a tab's `loader`, which the router runs when a link is hovered or
 * touched, so the page's `useQuery` finds the read under way (ADR 0009). On the
 * server it does nothing: `api` calls `/api` by a relative URL, which only the
 * browser resolves.
 */
export const prefetchInBrowser = <T, E, Key extends QueryKey>(
  queryClient: QueryClient,
  options: QueryExecuteOptions<T, E, T, T, Key>
): void => {
  if (import.meta.env.SSR) {
    return;
  }

  // A failed read shows on the page, which reads it again.
  queryClient.query(options).catch(() => null);
};
