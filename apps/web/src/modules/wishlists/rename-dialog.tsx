import { useMutation } from "@tanstack/react-query";

import { Rename } from "@wishlist/contracts/wishlists/wishlist";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { useEditForm } from "#/modules/app/use-edit-form.ts";
import { refetchWishlists } from "#/modules/wishlists/wishlist-mutations.ts";

/** A form to rename the Wishlist, in a dialog, or a sheet on a phone. */
export const RenameDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController;
}) => {
  const rename = useMutation(
    api.wishlists.rename.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishlists(context);
      },
    })
  );

  const values = { name: wishlist.name };

  const form = useEditForm({
    controller,
    failed: m.wishlists_rename_failed(),
    save: async (payload) =>
      await rename.mutateAsync({ params: { id: wishlist.id }, payload }),
    schema: Rename,
    values,
  });

  return (
    <EditDialog
      controller={controller}
      form={form}
      submit={m.wishlists_rename()}
      title={m.wishlists_rename_title()}
      values={values}
    >
      <form.AppField name="name">
        {(field) => (
          <field.Root>
            <field.Label>{m.wishlists_name_label()}</field.Label>
            <field.Text />
          </field.Root>
        )}
      </form.AppField>
    </EditDialog>
  );
};
