import { createRootRouteWithContext } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { currentUserQueryOptions } from "#/modules/auth/current-user.ts";
import { RootDocument } from "#/modules/root/root-document.tsx";
import type { RouterContext } from "#/router.tsx";

import appCss from "#/styles.css?url";

export const Route = createRootRouteWithContext<RouterContext>()({
  // The current User, or `null`: read on the server for the first page, then
  // kept in the query cache until a Sign-in or a Sign-up drops it.
  beforeLoad: async ({ context }) => ({
    currentUser: await context.queryClient.query({
      ...currentUserQueryOptions,
      staleTime: "static",
    }),
  }),
  // No route matched the URL: the router flags the match it renders the 404
  // page in. A route that throws `notFound()` titles its own page.
  head: ({ matches }) => ({
    links: [{ href: appCss, rel: "stylesheet" }],
    meta: [
      { charSet: "utf-8" },
      {
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
        name: "viewport",
      },
      {
        title: matches.some((match) => match._notFound === true)
          ? pageTitle(m.app_not_found_title())
          : pageTitle(),
      },
    ],
  }),
  shellComponent: RootDocument,
});
