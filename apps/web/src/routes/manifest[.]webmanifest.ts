import { createFileRoute } from "@tanstack/react-router";

import { webAppManifest } from "#/modules/pwa/web-app-manifest.ts";

// Served, not a static file, so its name and description follow the Language
// of the request. The `<link rel="manifest">` sends the `language` cookie.
export const Route = createFileRoute("/manifest.webmanifest")({
  server: {
    handlers: {
      GET: () =>
        Response.json(webAppManifest(), {
          headers: {
            "Cache-Control": "no-cache",
            "Content-Type": "application/manifest+json",
            Vary: "Accept-Language, Cookie",
          },
        }),
    },
  },
});
