import { useMutation } from "@tanstack/react-query";

import { Rename } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { TextField } from "#/modules/app/text-field.tsx";
import { useWishlistEditForm } from "#/modules/wishlists/use-wishlist-edit-form.ts";
import type { WishlistEditDialogProps } from "#/modules/wishlists/use-wishlist-edit-form.ts";

/** A form to rename the Wishlist, in a dialog, or a sheet on a phone. */
export const RenameDialog = ({
  wishlist,
  controller,
}: WishlistEditDialogProps) => {
  const rename = useMutation(api.wishlists.rename.mutationOptions());

  const form = useWishlistEditForm({
    controller,
    failed: m.wishlists_rename_failed(),
    save: async (payload) =>
      await rename.mutateAsync({ params: { id: wishlist.id }, payload }),
    schema: Rename,
    values: { name: wishlist.name },
  });

  return (
    <EditDialog
      controller={controller}
      form={form}
      submit={m.wishlists_rename()}
      title={m.wishlists_rename_title()}
    >
      <form.AppField name="name">
        {(field) => (
          <TextField field={field} label={m.wishlists_name_label()} />
        )}
      </form.AppField>
    </EditDialog>
  );
};
