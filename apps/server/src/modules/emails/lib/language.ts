import type { HttpServerRequest } from "effect/http";

import {
  baseLocale,
  cookieName,
  extractLocaleFromHeader,
  toLocale,
} from "@zenvie/i18n/runtime";
import type { Locale } from "@zenvie/i18n/runtime";

/**
 * The Language of `request`, as the web app resolves a page's: its `language`
 * cookie, then its `Accept-Language`, then English.
 */
export const requestLanguage = (
  request: HttpServerRequest.HttpServerRequest
): Locale =>
  toLocale(request.cookies[cookieName]) ??
  extractLocaleFromHeader(
    new Request("http://localhost", {
      headers: { "accept-language": request.headers["accept-language"] ?? "" },
    })
  ) ??
  baseLocale;
