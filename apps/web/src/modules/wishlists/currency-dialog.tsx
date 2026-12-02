import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { ChangeCurrency } from "@wishlist/contracts/wishlists/wishlist";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { renderCurrencyField } from "#/modules/wishlists/currency-field.tsx";
import { refetchWishlists } from "#/modules/wishlists/wishlist-mutations.ts";

const decodeChangeCurrency = Schema.decodeSync(ChangeCurrency);

const useCurrencyForm = (
  wishlist: Wishlist,
  controller: ResponsiveDialogController
) => {
  const change = useMutation(
    api.wishlists.changeCurrency.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishlists(context);
      },
    })
  );

  return useAppForm({
    ...schemaFormOptions(ChangeCurrency, { currency: wishlist.currency }),
    onSubmit: async ({ value }) => {
      await orSubmitFailed(
        change.mutateAsync({
          params: { id: wishlist.id },
          payload: decodeChangeCurrency(value),
        }),
        m.wishlists_currency_failed()
      );
      controller.close();
    },
  });
};

/** A form to change the currency of the Wishlist, in a dialog, or a sheet on a phone. */
export const CurrencyDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController;
}) => {
  const form = useCurrencyForm(wishlist, controller);

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the Wishlist as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset({ currency: wishlist.currency });
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {m.wishlists_currency_title()}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {m.wishlists_currency_description()}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="currency">{renderCurrencyField}</form.AppField>
            <form.Errors />
            <ResponsiveDialogFooter>
              <form.SubmitButton>
                {m.wishlists_currency_submit()}
              </form.SubmitButton>
            </ResponsiveDialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};
