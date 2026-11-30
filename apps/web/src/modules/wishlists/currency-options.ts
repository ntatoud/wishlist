import { CURRENCIES } from "@wishlist/contracts/wishlists/wishlist";
import { currencyName } from "@wishlist/i18n/format";

/**
 * Every currency a Wishlist accepts, as `EUR · Euro`, named in the current
 * Language. Called at render time: the Language is per request on the server.
 */
export const currencyOptions = () =>
  CURRENCIES.map((code) => ({
    label: `${code} · ${currencyName(code)}`,
    value: code,
  }));
