import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { Rename } from "@wishlist/contracts/wishlists/wishlist";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@wishlist/ui/dialog";

import { api } from "#/lib/api.ts";

const decodeRename = Schema.decodeSync(Rename);

/** A form to rename the Wishlist, in a dialog. */
export const RenameDialog = ({
  wishlist,
  open,
  onOpenChange,
}: {
  readonly wishlist: Wishlist;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) => {
  const rename = useMutation(
    api.wishlists.rename.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, { client }) => {
        await client.invalidateQueries({ queryKey: api.wishlists.mine.key() });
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
        "Could not rename your Wishlist. Try again."
      );
      onOpenChange(false);
    },
  });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename your Wishlist</DialogTitle>
        </DialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="name">
              {(field) => (
                <field.Root>
                  <field.Label>Name</field.Label>
                  <field.Text />
                </field.Root>
              )}
            </form.AppField>
            <DialogFooter>
              <form.SubmitButton>Rename</form.SubmitButton>
            </DialogFooter>
          </form.Root>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  );
};
