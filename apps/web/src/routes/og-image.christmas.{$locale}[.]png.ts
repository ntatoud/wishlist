import { createFileRoute } from "@tanstack/react-router";

import { serveOpenGraphImage } from "#/modules/open-graph/serve-open-graph-image.ts";

// The image of the Christmas theme, at a URL of its own: a CDN keeps each
// image until the next deploy, whatever the Feature flag says since.
export const Route = createFileRoute("/og-image/christmas/{$locale}.png")({
  server: {
    handlers: {
      GET: async ({ params, request }) =>
        await serveOpenGraphImage(request, params.locale, { christmas: true }),
    },
  },
});
