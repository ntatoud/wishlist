import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { paraglideMiddleware } from "@wishlist/i18n/server";

/**
 * Every request runs in its Language, read from its `language` cookie, then its `Accept-Language`: the server render
 * (`<html lang>`, the messages) and the browser agree on it from the first paint.
 */
export default createServerEntry({
  fetch: async (request, options) =>
    await paraglideMiddleware(
      request,
      async () => await handler.fetch(request, options)
    ),
});
