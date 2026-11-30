import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { ChangeCurrency } from "@wishlist/contracts/wishlists/wishlist";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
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

const decodeChangeCurrency = Schema.decodeSync(ChangeCurrency);

/** A form to change the currency of the Wishlist, in a dialog. */
export const CurrencyDialog = ({
  wishlist,
  open,
  onOpenChange,
}: {
  readonly wishlist: Wishlist;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) => {
  const change = useMutation(
    api.wishlists.changeCurrency.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, { client }) => {
        await client.invalidateQueries({ queryKey: api.wishlists.mine.key() });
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
        "Could not change the currency. Try again."
      );
      onOpenChange(false);
    },
  });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change the currency</DialogTitle>
          <DialogDescription>
            Prices keep their amounts: 20 EUR becomes 20 USD, not converted.
          </DialogDescription>
        </DialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="currency">
              {(field) => (
                <field.Root>
                  <field.Label>Currency</field.Label>
                  <field.Combobox
                    options={currencyOptions}
                    placeholder="Search a currency"
                  />
                </field.Root>
              )}
            </form.AppField>
            <DialogFooter>
              <form.SubmitButton>Change</form.SubmitButton>
            </DialogFooter>
          </form.Root>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  );
};
