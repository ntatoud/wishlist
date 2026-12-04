import { Result } from "effect";
import { HttpServerRequest } from "effect/http";

import {
  baseLocale,
  cookieName,
  extractLocaleFromHeader,
  toLocale,
} from "@zenvie/i18n/runtime";
import type { Locale } from "@zenvie/i18n/runtime";

/**
 * The Language of `request`, as the web app resolves a page's: its `language`
 * cookie, then its `Accept-Language`, then English. The host hands the server
 * a Web `Request`, which `toWebResult` returns as is.
 */
export const requestLanguage = (
  request: HttpServerRequest.HttpServerRequest
): Locale =>
  toLocale(request.cookies[cookieName]) ??
  Result.getOrUndefined(
    Result.map(HttpServerRequest.toWebResult(request), extractLocaleFromHeader)
  ) ??
  baseLocale;
