import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Effect, Schema } from "effect";

import {
  Currency,
  DEFAULT_CURRENCY,
  EventDate,
  WISHLIST_LIMIT,
  WishlistLimitReached,
  WishlistName,
} from "@wishlist/contracts/wishlists/wishlist";
import {
  optionalText,
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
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
import { letItSnow } from "#/modules/easter-egg/christmas/let-it-snow.ts";
import { renderCurrencyField } from "#/modules/wishlists/currency-field.tsx";
import { refetchWishlists } from "#/modules/wishlists/wishlist-mutations.ts";

/** `NewWishlist` as the form holds it: an empty event date is none. */
const NewWishlistForm = Schema.Struct({
  currency: Currency,
  eventDate: optionalText(EventDate),
  name: WishlistName,
});

const decodeNewWishlist = Schema.decodeSync(NewWishlistForm);

const emptyWishlist: typeof NewWishlistForm.Encoded = {
  currency: DEFAULT_CURRENCY,
  eventDate: "",
  name: "",
};

const isLimitReached = Schema.is(WishlistLimitReached);

const useCreateWishlistForm = () => {
  const navigate = useNavigate();

  const create = useMutation(
    api.wishlists.create.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        // A new Wishlist is a little celebration: it snows in the Christmas theme.
        letItSnow();
        await refetchWishlists(context);
      },
    })
  );

  return useAppForm({
    ...schemaFormOptions(NewWishlistForm, emptyWishlist),
    onSubmit: async ({ value }) => {
      const created = await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            new SubmitFailedError(
              isLimitReached(error)
                ? m.wishlists_limit_reached({ limit: WISHLIST_LIMIT })
                : m.wishlists_create_failed(),
              { cause: error }
            ),
          try: async () =>
            await create.mutateAsync({ payload: decodeNewWishlist(value) }),
        })
      );

      await navigate({ params: { id: created.id }, to: "/wishlists/$id" });
    },
  });
};

/**
 * The form that creates a Wishlist, in a dialog, or a sheet on a phone: a
 * name, a currency and an optional event date. Once created, the Wishlist
 * opens.
 */
export const CreateWishlistDialog = ({
  controller,
}: {
  readonly controller: ResponsiveDialogController;
}) => {
  const form = useCreateWishlistForm();

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from an empty form.
      onOpenChange={(open) => {
        if (open) {
          form.reset(emptyWishlist);
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {m.wishlists_create_title()}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {m.wishlists_create_description()}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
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
            <form.AppField name="currency">{renderCurrencyField}</form.AppField>
            <form.AppField name="eventDate">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishlists_event_date_label()}</field.Label>
                  <field.Text type="date" />
                </field.Root>
              )}
            </form.AppField>
            <ResponsiveDialogFooter>
              <form.SubmitButton>
                {m.wishlists_create_submit()}
              </form.SubmitButton>
            </ResponsiveDialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};
