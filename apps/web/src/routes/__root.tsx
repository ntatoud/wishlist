import { createRootRouteWithContext } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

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
  head: () => ({
    links: [{ href: appCss, rel: "stylesheet" }],
    meta: [
      { charSet: "utf-8" },
      {
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
        name: "viewport",
      },
      { title: m.common_app_name() },
    ],
  }),
  shellComponent: RootDocument,
});
