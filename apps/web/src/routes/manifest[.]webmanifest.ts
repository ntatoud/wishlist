import { createFileRoute } from "@tanstack/react-router";

import { readFeatureFlagsOnServer } from "#/modules/feature-flags/read-feature-flags-on-server.ts";
import { webAppManifest } from "#/modules/pwa/web-app-manifest.ts";

// Served, not a static file, so its name and description follow the Language
// of the request (the `<link rel="manifest">` sends the `language` cookie), its
// colors the device's scheme hint, and its colors and icons the Christmas
// theme's Feature flag.
export const Route = createFileRoute("/manifest.webmanifest")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const featureFlags = await readFeatureFlagsOnServer();

        return Response.json(
          webAppManifest({
            christmas: featureFlags["christmas-theme"],
            request,
          }),
          {
            headers: {
              "Cache-Control": "no-cache",
              "Content-Type": "application/manifest+json",
              Vary: "Accept-Language, Cookie, Sec-CH-Prefers-Color-Scheme",
            },
          }
        );
      },
    },
  },
});
