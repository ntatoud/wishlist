import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { paraglideMiddleware } from "@wishlist/i18n/server";

/**
 * Every request runs in its Language, read from its `language` cookie, then its `Accept-Language`: the server render
 * (`<html lang>`, the messages) and the browser agree on it from the first paint.
 *
 * Every page asks for the device's color scheme on the next requests (`Accept-CH`): the web app manifest reads it under
 * System, since an installed app on Android takes its colors from there. A copy, since a response's headers can be
 * read-only.
 */
export default createServerEntry({
  fetch: async (request, options) => {
    const response = await paraglideMiddleware(
      request,
      async () => await handler.fetch(request, options)
    );

    if (!(response.headers.get("content-type") ?? "").startsWith("text/html")) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.append("Accept-CH", "Sec-CH-Prefers-Color-Scheme");

    return new Response(response.body, {
      headers,
      status: response.status,
      statusText: response.statusText,
    });
  },
});
