import { createFileRoute } from "@tanstack/react-router";

import { webAppManifest } from "#/modules/pwa/web-app-manifest.ts";

// Served, not a static file, so its name, description and colors follow the
// Language and color scheme of the request: the `<link rel="manifest">` sends
// the cookies, and the color scheme hint the server asks for (`server.ts`).
export const Route = createFileRoute("/manifest.webmanifest")({
  server: {
    handlers: {
      GET: ({ request }) =>
        Response.json(webAppManifest(request), {
          headers: {
            "Cache-Control": "no-cache",
            "Content-Type": "application/manifest+json",
            Vary: "Accept-Language, Cookie, Sec-CH-Prefers-Color-Scheme",
          },
        }),
    },
  },
});
