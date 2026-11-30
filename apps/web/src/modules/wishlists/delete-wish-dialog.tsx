import { useMutation } from "@tanstack/react-query";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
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
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { refetchWishes } from "#/modules/wishlists/wishlist-mutations.ts";

/** Asks before deleting the Wish, which its Owner never sees again. */
export const DeleteWishDialog = ({
  wish,
  controller,
}: {
  readonly wish: OwnedWish;
  readonly controller: AlertDialogController;
}) => {
  const remove = useMutation(
    api.wishlists.deleteWish.mutationOptions({
      onError: () => {
        toast.error(m.wishes_delete_failed());
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        controller.close();
        await refetchWishes(context);
      },
    })
  );

  return (
    <AlertDialog controller={controller}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {m.wishes_delete_title({ title: wish.title })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {m.wishes_delete_description()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.wishes_delete_cancel()}</AlertDialogCancel>
          <AlertDialogAction
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate({ params: { id: wish.id } });
            }}
            variant="destructive"
          >
            {m.wishes_delete()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
