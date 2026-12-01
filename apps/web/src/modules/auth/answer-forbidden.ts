import { createIsomorphicFn } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";

import { HTTP_FORBIDDEN } from "@wishlist/contracts/http-status";

/**
 * Makes the server render answer 403, for a page rendered as Forbidden. In
 * the browser, where the page is already served, it does nothing: it has no
 * client implementation.
 */
export const answerForbidden = createIsomorphicFn().server(() => {
  setResponseStatus(HTTP_FORBIDDEN);
});
