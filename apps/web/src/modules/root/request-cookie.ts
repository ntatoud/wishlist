import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

/** The request's `Cookie` header on the server; `null` in the browser, which reads `document.cookie` itself. */
export const requestCookie = createIsomorphicFn()
  .server(() => getRequest().headers.get("cookie"))
  .client(() => null);
