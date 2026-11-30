import { CURRENCIES } from "@wishlist/contracts/wishlists/wishlist";

const names = new Intl.DisplayNames(undefined, { type: "currency" });

/** Every currency a Wishlist accepts, as `EUR · Euro`. */
export const currencyOptions = CURRENCIES.map((code) => ({
  label: `${code} · ${names.of(code) ?? code}`,
  value: code,
}));
