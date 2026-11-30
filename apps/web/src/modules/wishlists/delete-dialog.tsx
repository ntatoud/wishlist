import { useMutation } from "@tanstack/react-query";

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
        toast.error("Could not delete your Wishlist. Try again.");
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
          <AlertDialogTitle>Delete {wishlist.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            You will not see it again, and cannot undo this.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate({ params: { id: wishlist.id } });
            }}
            variant="destructive"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
