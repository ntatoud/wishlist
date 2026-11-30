import { createFileRoute } from "@tanstack/react-router";

import { handler } from "@wishlist/server/handler";

// Every /api/* request is served by the Effect app in apps/server.
export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      ANY: async ({ request }) => await handler(request),
    },
  },
});
