import { createFileRoute } from "@tanstack/react-router";

import { serveOpenGraphImage } from "#/modules/open-graph/serve-open-graph-image.ts";

// The Language is in the path, not read from the request: the crawler that
// fetches the picture sends no cookie, and a CDN caches it by URL.
export const Route = createFileRoute("/og-image/{$locale}.png")({
  server: {
    handlers: {
      GET: async ({ params, request }) =>
        await serveOpenGraphImage(request, params.locale, { christmas: false }),
    },
  },
});
