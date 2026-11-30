import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { ChangeCurrency } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@wishlist/ui/dialog";

import { api } from "#/lib/api.ts";
import { currencyOptions } from "#/modules/wishlists/currency-options.ts";
import type { WishlistDialogProps } from "#/modules/wishlists/wishlist-dialog-props.ts";
import { refetchMine } from "#/modules/wishlists/wishlist-mutations.ts";

const decodeChangeCurrency = Schema.decodeSync(ChangeCurrency);

/** A form to change the currency of the Wishlist, in a dialog. */
export const CurrencyDialog = ({
  wishlist,
  open,
  onOpenChange,
}: WishlistDialogProps) => {
  const change = useMutation(
    api.wishlists.changeCurrency.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchMine(context);
      },
    })
  );

  const form = useAppForm({
    ...schemaFormOptions(ChangeCurrency, { currency: wishlist.currency }),
    onSubmit: async ({ value }) => {
      await orSubmitFailed(
        change.mutateAsync({
          params: { id: wishlist.id },
          payload: decodeChangeCurrency(value),
        }),
        m.wishlists_currency_failed()
      );
      onOpenChange(false);
    },
  });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m.wishlists_currency_title()}</DialogTitle>
          <DialogDescription>
            {m.wishlists_currency_description()}
          </DialogDescription>
        </DialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="currency">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishlists_currency_label()}</field.Label>
                  <field.Combobox
                    options={currencyOptions()}
                    placeholder={m.wishlists_currency_search()}
                  />
                </field.Root>
              )}
            </form.AppField>
            <DialogFooter>
              <form.SubmitButton>
                {m.wishlists_currency_submit()}
              </form.SubmitButton>
            </DialogFooter>
          </form.Root>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  );
};
