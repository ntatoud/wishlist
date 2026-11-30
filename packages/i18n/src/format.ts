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
