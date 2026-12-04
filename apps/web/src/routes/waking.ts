import { createFileRoute } from "@tanstack/react-router";

import { wakingDocument } from "#/modules/pwa/waking-document.ts";

// Read by the service worker (`src/modules/pwa/service-worker/sw.js`) when it installs, not visited.
export const Route = createFileRoute("/waking")({
  server: {
    handlers: {
      GET: () =>
        new Response(wakingDocument(), {
          headers: {
            "Cache-Control": "no-cache",
            "Content-Type": "text/html; charset=utf-8",
          },
        }),
    },
  },
});
