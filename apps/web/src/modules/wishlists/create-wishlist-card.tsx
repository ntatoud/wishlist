import { useMutation } from "@tanstack/react-query";
import { Effect, Schema } from "effect";

import {
  DEFAULT_CURRENCY,
  NewWishlist,
  WishlistLimitReached,
} from "@wishlist/contracts/wishlists/wishlist";
import {
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@wishlist/ui/card";

import { api } from "#/lib/api.ts";
import { currencyOptions } from "#/modules/wishlists/currency-options.ts";
import { refetchMine } from "#/modules/wishlists/wishlist-mutations.ts";

const decodeNewWishlist = Schema.decodeSync(NewWishlist);

const emptyWishlist: typeof NewWishlist.Encoded = {
  currency: DEFAULT_CURRENCY,
  name: "",
};

const isLimitReached = Schema.is(WishlistLimitReached);

/** What My Wishlist shows a User with no Wishlist: the form to create it. */
export const CreateWishlistCard = () => {
  const create = useMutation(
    api.wishlists.create.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchMine(context);
      },
    })
  );

  const form = useAppForm({
    ...schemaFormOptions(NewWishlist, emptyWishlist),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            new SubmitFailedError(
              isLimitReached(error)
                ? "You already have a Wishlist. Reload the page to see it."
                : "Could not create your Wishlist. Try again.",
              { cause: error }
            ),
          try: async () =>
            await create.mutateAsync({ payload: decodeNewWishlist(value) }),
        })
      );
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your Wishlist</CardTitle>
        <CardDescription>
          Name it, and pick the currency of its prices.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="name">
              {(field) => (
                <field.Root>
                  <field.Label>Name</field.Label>
                  <field.Text placeholder="My birthday" />
                </field.Root>
              )}
            </form.AppField>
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
            <form.SubmitButton>Create</form.SubmitButton>
          </form.Root>
        </form.AppForm>
      </CardContent>
    </Card>
  );
};
