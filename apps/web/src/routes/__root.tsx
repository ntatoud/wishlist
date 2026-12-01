import { createRootRouteWithContext } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { pageTitle } from "#/modules/app/page-title.ts";
import { currentUserQueryOptions } from "#/modules/auth/current-user.ts";
import { featureFlagsQueryOptions } from "#/modules/feature-flags/feature-flags.ts";
import { openGraphMeta } from "#/modules/open-graph/open-graph-meta.ts";
import { CATCH_INSTALL_PROMPT } from "#/modules/pwa/install-prompt.ts";
import { RootDocument } from "#/modules/root/root-document.tsx";
import type { RouterContext } from "#/router.tsx";

// Imported, not linked by `?url`: TanStack Start then links it in the head
// of every page, from the build's manifest, and in dev from the module graph,
// bundled (`experimental.bundledDev`) or not. Tailwind skips a `?url` import,
// so the bundled dev server would send the stylesheet uncompiled.
import "#/styles.css";

// Not in development: the worker would serve Vite's modules from its cache.
const REGISTER_SERVICE_WORKER = `navigator.serviceWorker?.register("/sw.js", { updateViaCache: "none" });`;

export const Route = createRootRouteWithContext<RouterContext>()({
  // The current User, or `null`: read on the server for the first page, then
  // kept in the query cache until a Sign-in or a Sign-up drops it. The Feature
  // flags are read again once stale, on a navigation.
  beforeLoad: async ({ context }) => {
    const [currentUser, featureFlags] = await Promise.all([
      context.queryClient.query({
        ...currentUserQueryOptions,
        staleTime: "static",
      }),
      context.queryClient.query(featureFlagsQueryOptions),
    ]);

    return { currentUser, featureFlags };
  },
  head: () => ({
    links: [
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
      { title: pageTitle() },
      ...openGraphMeta(),
    ],
    scripts: [
      { children: CATCH_INSTALL_PROMPT },
      ...(import.meta.env.PROD ? [{ children: REGISTER_SERVICE_WORKER }] : []),
    ],
  }),
  shellComponent: RootDocument,
});
