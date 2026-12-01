import { createRootRouteWithContext } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { rendersNotFoundPage } from "#/modules/app/not-found.ts";
import { pageTitle } from "#/modules/app/page-title.ts";
import { currentUserQueryOptions } from "#/modules/auth/current-user.ts";
import { RootDocument } from "#/modules/root/root-document.tsx";
import type { RouterContext } from "#/router.tsx";

import appCss from "#/styles.css?url";

// Not in development: the worker would serve Vite's modules from its cache.
const REGISTER_SERVICE_WORKER = `navigator.serviceWorker?.register("/sw.js", { updateViaCache: "none" });`;

export const Route = createRootRouteWithContext<RouterContext>()({
  // The current User, or `null`: read on the server for the first page, then
  // kept in the query cache until a Sign-in or a Sign-up drops it.
  beforeLoad: async ({ context }) => ({
    currentUser: await context.queryClient.query({
      ...currentUserQueryOptions,
      staleTime: "static",
    }),
  }),
  head: ({ matches }) => ({
    links: [
      { href: appCss, rel: "stylesheet" },
      // With the `language` cookie, so its name is in the User's Language.
      {
        crossOrigin: "use-credentials",
        href: "/manifest.webmanifest",
        rel: "manifest",
      },
      { href: "/icons/icon.svg", rel: "icon", type: "image/svg+xml" },
      { href: "/apple-touch-icon.png", rel: "apple-touch-icon" },
    ],
    meta: [
      { charSet: "utf-8" },
      {
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
        name: "viewport",
      },
      { content: m.app_description(), name: "description" },
      // iOS reads the status bar of an installed app from here only; the page
      // already pads under it (`viewport-fit=cover`).
      {
        content: "black-translucent",
        name: "apple-mobile-web-app-status-bar-style",
      },
      {
        title: rendersNotFoundPage(matches)
          ? pageTitle(m.app_not_found_title())
          : pageTitle(),
      },
    ],
    scripts: import.meta.env.PROD
      ? [{ children: REGISTER_SERVICE_WORKER }]
      : [],
  }),
  shellComponent: RootDocument,
});
