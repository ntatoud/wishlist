import { useMutation } from "@tanstack/react-query";

import { m } from "@wishlist/i18n/messages";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import type { WishlistDialogProps } from "#/modules/wishlists/wishlist-dialog-props.ts";
import { refetchMine } from "#/modules/wishlists/wishlist-mutations.ts";

/** Asks before deleting the Wishlist, which its Owner never sees again. */
export const DeleteDialog = ({
  wishlist,
  open,
  onOpenChange,
}: WishlistDialogProps) => {
  const remove = useMutation(
    api.wishlists.delete.mutationOptions({
      onError: () => {
        toast.error(m.wishlists_delete_failed());
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        onOpenChange(false);
        await refetchMine(context);
      },
    })
  );

  return (
    <AlertDialog onOpenChange={onOpenChange} open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {m.wishlists_delete_title({ name: wishlist.name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {m.wishlists_delete_description()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.wishlists_delete_cancel()}</AlertDialogCancel>
          <AlertDialogAction
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate({ params: { id: wishlist.id } });
            }}
            variant="destructive"
          >
            {m.wishlists_delete()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
