import { createFileRoute } from "@tanstack/react-router";

import { readFeatureFlagsOnServer } from "#/modules/feature-flags/read-feature-flags-on-server.ts";
import { wakingDocument } from "#/modules/pwa/waking-document.ts";

// Read by the service worker (`src/modules/pwa/service-worker/sw.js`) when it
// installs, and again after each page, not visited: its theme follows the
// Christmas theme's Feature flag.
export const Route = createFileRoute("/waking")({
  server: {
    handlers: {
      GET: async () => {
        const featureFlags = await readFeatureFlagsOnServer();

        return new Response(
          wakingDocument({ christmas: featureFlags["christmas-theme"] }),
          {
            headers: {
              "Cache-Control": "no-cache",
              "Content-Type": "text/html; charset=utf-8",
            },
          }
        );
      },
    },
  },
});
