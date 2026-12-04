import { Schema } from "effect";

import { Rename } from "@zenvie/contracts/wishlists/wishlist";
import type { Wishlist } from "@zenvie/contracts/wishlists/wishlist";
import { schemaFormOptions, useAppForm } from "@zenvie/form";
import { m } from "@zenvie/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@zenvie/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@zenvie/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import {
  refetchWishlists,
  useSubmitChange,
} from "#/modules/wishlists/wishlist-mutations.ts";

const decodeRename = Schema.decodeSync(Rename);

const useRenameForm = (
  wishlist: Wishlist,
  controller: ResponsiveDialogController
) => {
  const submit = useSubmitChange(refetchWishlists);

  return useAppForm({
    ...schemaFormOptions(Rename, { name: wishlist.name }),
    onSubmit: async ({ value }) => {
      await submit(
        api.wishlists.rename.effect({
          params: { id: wishlist.id },
          payload: decodeRename(value),
        }),
        m.wishlists_rename_failed()
      );
      controller.close();
    },
  });
};

/** A form to rename the Wishlist, in a dialog, or a sheet on a phone. */
export const RenameDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController;
}) => {
  const form = useRenameForm(wishlist, controller);

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the Wishlist as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset({ name: wishlist.name });
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {m.wishlists_rename_title()}
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="name">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishlists_name_label()}</field.Label>
                  <field.Text />
                </field.Root>
              )}
            </form.AppField>
            <form.DialogFooter>
              <form.SubmitButton>{m.wishlists_rename()}</form.SubmitButton>
            </form.DialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};
