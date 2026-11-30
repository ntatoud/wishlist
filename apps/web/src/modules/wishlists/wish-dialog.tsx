import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@wishlist/ui/dialog";
import type { DialogController } from "@wishlist/ui/dialog";

import { api } from "#/lib/api.ts";
import {
  wishFormSchema,
  wishFormValues,
} from "#/modules/wishlists/wish-form.ts";
import { refetchWishes } from "#/modules/wishlists/wishlist-mutations.ts";

/**
 * The form of a Wish, in a dialog: it adds a Wish to `wishlist` when `wish`
 * is `null`, and edits `wish` otherwise.
 */
export const WishDialog = ({
  wishlist,
  wish,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly wish: OwnedWish | null;
  readonly controller: DialogController;
}) => {
  const schema = wishFormSchema(wishlist.currency);
  const decode = Schema.decodeSync(schema);

  const add = useMutation(
    api.wishlists.addWish.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishes(context);
      },
    })
  );

  const edit = useMutation(
    api.wishlists.editWish.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishes(context);
      },
    })
  );

  const form = useAppForm({
    ...schemaFormOptions(schema, wishFormValues(wish, wishlist.currency)),
    onSubmit: async ({ value }) => {
      const payload = decode(value);

      await (wish === null
        ? orSubmitFailed(
            add.mutateAsync({ params: { id: wishlist.id }, payload }),
            m.wishes_add_failed()
          )
        : orSubmitFailed(
            edit.mutateAsync({ params: { id: wish.id }, payload }),
            m.wishes_edit_failed()
          ));
      controller.close();
    },
  });

  const words =
    wish === null
      ? { submit: m.wishes_add_submit(), title: m.wishes_add_title() }
      : { submit: m.wishes_edit_submit(), title: m.wishes_edit_title() };

  return (
    <Dialog
      controller={controller}
      // Mounted while closed: each open starts from the Wish as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset(wishFormValues(wish, wishlist.currency));
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{words.title}</DialogTitle>
        </DialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="title">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishes_title_label()}</field.Label>
                  <field.Text placeholder={m.wishes_title_placeholder()} />
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="url">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishes_url_label()}</field.Label>
                  <field.Text
                    placeholder={m.wishes_url_placeholder()}
                    type="url"
                  />
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="price">
              {(field) => (
                <field.Root>
                  <field.Label>
                    {m.wishes_price_label({ currency: wishlist.currency })}
                  </field.Label>
                  <field.Text inputMode="decimal" />
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="note">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishes_note_label()}</field.Label>
                  <field.Textarea placeholder={m.wishes_note_placeholder()} />
                </field.Root>
              )}
            </form.AppField>
            <DialogFooter>
              <form.SubmitButton>{words.submit}</form.SubmitButton>
            </DialogFooter>
          </form.Root>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  );
};
