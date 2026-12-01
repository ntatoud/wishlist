import type { ReactElement } from "react";

import { CURRENCIES } from "@wishlist/contracts/wishlists/wishlist";
import type { FieldComponents } from "@wishlist/form";
import { currencyName } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";

/**
 * Every currency a Wishlist accepts, as `EUR · Euro`, named in the current
 * Language. Called at render time: the Language is per request on the server.
 */
const currencyOptions = () =>
  CURRENCIES.map((code) => ({
    label: `${code} · ${currencyName(code)}`,
    value: code,
  }));

/** The currency of a Wishlist, searched by code or name: the children of its `form.AppField`. */
export const renderCurrencyField = (field: FieldComponents): ReactElement => (
  <field.Root>
    <field.Label>{m.wishlists_currency_label()}</field.Label>
    <field.Combobox
      options={currencyOptions()}
      placeholder={m.wishlists_currency_search()}
    />
  </field.Root>
);
