import { useMutation } from "@tanstack/react-query";

import { ChangeCurrency } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { renderCurrencyField } from "#/modules/wishlists/currency-field.tsx";
import { useWishlistEditForm } from "#/modules/wishlists/use-wishlist-edit-form.ts";
import type { WishlistEditDialogProps } from "#/modules/wishlists/use-wishlist-edit-form.ts";

/** A form to change the currency of the Wishlist, in a dialog, or a sheet on a phone. */
export const CurrencyDialog = ({
  wishlist,
  controller,
}: WishlistEditDialogProps) => {
  const change = useMutation(api.wishlists.changeCurrency.mutationOptions());

  const form = useWishlistEditForm({
    controller,
    failed: m.wishlists_currency_failed(),
    save: async (payload) =>
      await change.mutateAsync({ params: { id: wishlist.id }, payload }),
    schema: ChangeCurrency,
    values: { currency: wishlist.currency },
  });

  return (
    <EditDialog
      controller={controller}
      description={m.wishlists_currency_description()}
      form={form}
      submit={m.wishlists_currency_submit()}
      title={m.wishlists_currency_title()}
    >
      <form.AppField name="currency">{renderCurrencyField}</form.AppField>
    </EditDialog>
  );
};
