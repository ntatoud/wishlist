import { QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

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
  // Fresh for 30 seconds: a page left and opened again within that time shows
  // its data without reading it again (ADR 0009).
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000 } },
  });

  const router = createTanStackRouter({
    context: { queryClient } satisfies RouterContext,
    defaultNotFoundComponent: NotFoundPage,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    // Pages slide and fade like a native app's (`src/styles.css`).
    defaultViewTransition: viewTransition,
    routeTree,
    scrollRestoration: true,
  });

  // Sends the queries the server read (the current User, the Feature flags)
  // with the page, so the first navigation in the browser does not read them
  // again before it moves (ADR 0009). It also provides the QueryClient.
  setupRouterSsrQueryIntegration({ queryClient, router });

  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
