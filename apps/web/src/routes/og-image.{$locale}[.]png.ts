import { createFileRoute } from "@tanstack/react-router";

import { cookieName, isLocale } from "@wishlist/i18n/runtime";
import { paraglideMiddleware } from "@wishlist/i18n/server";

import { renderOpenGraphImage } from "#/modules/open-graph/render-open-graph-image.tsx";

// The Language is in the path, not read from the request: the crawler that
// fetches the picture sends no cookie, and a CDN caches it by URL.
export const Route = createFileRoute("/og-image/{$locale}.png")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        if (!isLocale(params.locale)) {
          return new Response(null, { status: 404 });
        }

        // The messages and formats read the Language of the request: render
        // in that of the path, as if the cookie named it.
        return await paraglideMiddleware(
          new Request(request.url, {
            headers: { cookie: `${cookieName}=${params.locale}` },
          }),
          renderOpenGraphImage
        );
      },
    },
  },
});
