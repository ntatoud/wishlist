import { createFileRoute } from "@tanstack/react-router";

import source from "#/modules/pwa/service-worker/sw.js?raw";

// Served from the root, not from /assets, so the worker's scope is the whole
// app. The browser compares it byte for byte on each visit: it must not be
// cached on the way.
export const Route = createFileRoute("/sw.js")({
  server: {
    handlers: {
      GET: () =>
        new Response(source, {
          headers: {
            "Cache-Control": "no-cache",
            "Content-Type": "text/javascript; charset=utf-8",
          },
        }),
    },
  },
});
