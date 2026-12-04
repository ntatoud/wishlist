import { cookieName, locales } from "@zenvie/i18n/runtime";
import type { Locale } from "@zenvie/i18n/runtime";
import { createCookieStorage, createPreference } from "@zenvie/ui/preferences";

/**
 * The Language, a Preference kept in the cookie Paraglide reads (`cookieName`): the Preference writes it, Paraglide
 * only reads it (ADR 0004). It starts at `current`, the Language Paraglide resolved for this request or page.
 */
export const createLanguagePreference = (current: Locale) =>
  createPreference({
    attribute: "data-language",
    defaultValue: current,
    storage: createCookieStorage(cookieName),
    values: locales,
  });
