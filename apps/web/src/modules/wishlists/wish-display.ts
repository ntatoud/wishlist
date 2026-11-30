import { formatPrice } from "@wishlist/i18n/format";

/** The digits after the decimal point of `currency`'s minor unit: 2 for EUR, 0 for JPY, 3 for KWD. */
export const fractionDigitsOf = (currency: string): number =>
  new Intl.NumberFormat("en", {
    currency,
    style: "currency",
  }).resolvedOptions().maximumFractionDigits ?? 2;

/** A price kept in minor units of `currency`, as people write it in the current Language. */
export const formatWishPrice = (minor: number, currency: string): string =>
  formatPrice(minor / 10 ** fractionDigitsOf(currency), currency);

/** The site a link leads to, without its `www.`: "example.com". */
export const linkDomain = (url: string): string =>
  new URL(url).hostname.replace(/^www\./u, "");
