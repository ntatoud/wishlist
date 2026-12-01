import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";

import { NotFoundPage } from "#/modules/app/not-found-page.tsx";
import { viewTransition } from "#/modules/app/view-transition.ts";
import { defineLinkLanguageStrategy } from "#/modules/preferences/link-language.ts";
import { routeTree } from "#/routeTree.gen.ts";

export interface RouterContext {
  readonly queryClient: QueryClient;
}

export const getRouter = () => {
  // In the browser, before the first message renders: the server's Language.
  defineLinkLanguageStrategy();

  // One client per router: on the server that is one per request, so no cache
  // is shared between users.
  const queryClient = new QueryClient();

  return createTanStackRouter({
    context: { queryClient } satisfies RouterContext,
    defaultNotFoundComponent: NotFoundPage,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    // Pages slide and fade like a native app's (`src/styles.css`).
    defaultViewTransition: viewTransition,
    routeTree,
    scrollRestoration: true,
    Wrap: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
