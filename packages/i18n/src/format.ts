import { getLocale } from "#/paraglide/runtime.js";
import type { Locale } from "#/paraglide/runtime.js";

const dateTimeFormatOf = (locale: Locale): Intl.DateTimeFormat =>
  new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

// Built once per Language: a new Language fails the type check here until it has its format.
const dateTimeFormats: Readonly<Record<Locale, Intl.DateTimeFormat>> = {
  en: dateTimeFormatOf("en"),
  fr: dateTimeFormatOf("fr"),
};

/** A date and time, as people write them in the current Language: "Nov 30, 2026, 3:04 PM", "30 nov. 2026, 15:04". */
export const formatDateTime = (date: Date): string =>
  dateTimeFormats[getLocale()].format(date);

const dateFormatOf = (locale: Locale): Intl.DateTimeFormat =>
  new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

const dateFormats: Readonly<Record<Locale, Intl.DateTimeFormat>> = {
  en: dateFormatOf("en"),
  fr: dateFormatOf("fr"),
};

/** A day, without its time, as people write it in the current Language: "Nov 30, 2026", "30 nov. 2026". */
export const formatDate = (date: Date): string =>
  dateFormats[getLocale()].format(date);

/**
 * An amount of money in `currency` (ISO 4217, "EUR"), as people write it in the current Language: "€1,234.50",
 * "1 234,50 €". The Language sets the separators and where the symbol goes, never the currency.
 */
export const formatPrice = (amount: number, currency: string): string =>
  new Intl.NumberFormat(getLocale(), { currency, style: "currency" }).format(
    amount
  );

const currencyNamesOf = (locale: Locale): Intl.DisplayNames =>
  new Intl.DisplayNames(locale, { type: "currency" });

// Built once per Language, as the date formats.
const currencyNames: Readonly<Record<Locale, Intl.DisplayNames>> = {
  en: currencyNamesOf("en"),
  fr: currencyNamesOf("fr"),
};

/** The name of a currency (ISO 4217, "USD") in the current Language: "US Dollar", "dollar des États-Unis". */
export const currencyName = (currency: string): string =>
  currencyNames[getLocale()].of(currency) ?? currency;
