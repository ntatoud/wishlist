import { useMutation } from "@tanstack/react-query";

import { ChangeCurrency } from "@wishlist/contracts/wishlists/wishlist";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { useEditForm } from "#/modules/app/use-edit-form.ts";
import { renderCurrencyField } from "#/modules/wishlists/currency-field.tsx";
import { refetchWishlists } from "#/modules/wishlists/wishlist-mutations.ts";

/** A form to change the currency of the Wishlist, in a dialog, or a sheet on a phone. */
export const CurrencyDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController;
}) => {
  const change = useMutation(
    api.wishlists.changeCurrency.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishlists(context);
      },
    })
  );

  const values = { currency: wishlist.currency };

  const form = useEditForm({
    controller,
    failed: m.wishlists_currency_failed(),
    save: async (payload) =>
      await change.mutateAsync({ params: { id: wishlist.id }, payload }),
    schema: ChangeCurrency,
    values,
  });

  return (
    <EditDialog
      controller={controller}
      description={m.wishlists_currency_description()}
      form={form}
      submit={m.wishlists_currency_submit()}
      title={m.wishlists_currency_title()}
      values={values}
    >
      <form.AppField name="currency">{renderCurrencyField}</form.AppField>
    </EditDialog>
  );
};
