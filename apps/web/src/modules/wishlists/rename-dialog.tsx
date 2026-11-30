import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { Rename } from "@wishlist/contracts/wishlists/wishlist";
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
import { refetchMine } from "#/modules/wishlists/wishlist-mutations.ts";

const decodeRename = Schema.decodeSync(Rename);

/** A form to rename the Wishlist, in a dialog. */
export const RenameDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: DialogController;
}) => {
  const rename = useMutation(
    api.wishlists.rename.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchMine(context);
      },
    })
  );

  const form = useAppForm({
    ...schemaFormOptions(Rename, { name: wishlist.name }),
    onSubmit: async ({ value }) => {
      await orSubmitFailed(
        rename.mutateAsync({
          params: { id: wishlist.id },
          payload: decodeRename(value),
        }),
        m.wishlists_rename_failed()
      );
      controller.close();
    },
  });

  return (
    <Dialog
      controller={controller}
      // Mounted while closed: each open starts from the Wishlist as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset({ name: wishlist.name });
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m.wishlists_rename_title()}</DialogTitle>
        </DialogHeader>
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
            <DialogFooter>
              <form.SubmitButton>{m.wishlists_rename()}</form.SubmitButton>
            </DialogFooter>
          </form.Root>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  );
};
