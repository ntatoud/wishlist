import { CURRENCIES } from "@wishlist/contracts/wishlists/wishlist";
import { getLocale } from "@wishlist/i18n/runtime";
import type { Locale } from "@wishlist/i18n/runtime";

const namesIn = (locale: Locale) =>
  new Intl.DisplayNames(locale, { type: "currency" });

// Built once per Language: a new Language fails the type check here until it
// has its names.
const currencyNames: Readonly<Record<Locale, Intl.DisplayNames>> = {
  en: namesIn("en"),
  fr: namesIn("fr"),
};

/**
 * Every currency a Wishlist accepts, as `EUR · Euro`, named in the current
 * Language. Called at render time: the Language is per request on the server.
 */
export const currencyOptions = () => {
  const names = currencyNames[getLocale()];

  return CURRENCIES.map((code) => ({
    label: `${code} · ${names.of(code) ?? code}`,
    value: code,
  }));
};
