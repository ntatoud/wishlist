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
import { m } from "@wishlist/i18n/messages";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@wishlist/ui/card";

import { api } from "#/lib/api.ts";
import { letItSnow } from "#/modules/easter-egg/christmas/let-it-snow.ts";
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
        // A new Wishlist is a little celebration: it snows in the Christmas theme.
        letItSnow();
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
                ? m.wishlists_limit_reached()
                : m.wishlists_create_failed(),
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
        <CardTitle>{m.wishlists_create_title()}</CardTitle>
        <CardDescription>{m.wishlists_create_description()}</CardDescription>
      </CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="name">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishlists_name_label()}</field.Label>
                  <field.Text placeholder={m.wishlists_name_placeholder()} />
                </field.Root>
              )}
            </form.AppField>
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
            <form.SubmitButton>{m.wishlists_create_submit()}</form.SubmitButton>
          </form.Root>
        </form.AppForm>
      </CardContent>
    </Card>
  );
};
