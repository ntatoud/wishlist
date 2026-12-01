import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { paraglideMiddleware } from "@wishlist/i18n/server";

import { X_ROBOTS_TAG } from "#/modules/crawlers/robots.ts";
import { defineLinkLanguageStrategy } from "#/modules/preferences/link-language.ts";

defineLinkLanguageStrategy();

/**
 * Every request runs in its Language, read from its `language` cookie, then the
 * `language` param of a shared link, then its `Accept-Language`: the server render
 * (`<html lang>`, the messages) and the browser agree on it from the first paint.
 */
export default createServerEntry({
  fetch: async (request, options) => {
    const response = await paraglideMiddleware(
      request,
      async () => await handler.fetch(request, options)
    );

    // A copy: the headers of a Response from `fetch` or `Response.redirect` are immutable.
    const tagged = new Response(response.body, response);
    tagged.headers.set("X-Robots-Tag", X_ROBOTS_TAG);

    return tagged;
  },
});
