import { createRootRouteWithContext } from "@tanstack/react-router";

import { RootDocument } from "#/modules/root/root-document.tsx";
import type { RouterContext } from "#/router.tsx";

import appCss from "#/styles.css?url";

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    links: [{ href: appCss, rel: "stylesheet" }],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: "Wishlist" },
    ],
  }),
  shellComponent: RootDocument,
});
