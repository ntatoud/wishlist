import { useMutation } from "@tanstack/react-query";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { m } from "@wishlist/i18n/messages";
import type { Confirm } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { ConfirmDeleteDialog } from "#/modules/app/confirm-delete-dialog.tsx";
import { refetchWishes } from "#/modules/wishlists/wishlist-mutations.ts";

/** Asks `confirm` before deleting the Wish, which its Owner never sees again, and deletes it on yes. */
export const useDeleteWish = (confirm: Confirm<OwnedWish>) => {
  const remove = useMutation(
    api.wishlists.deleteWish.mutationOptions({
      onError: () => {
        toast.error(m.wishes_delete_failed());
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishes(context);
      },
    })
  );

  return async (wish: OwnedWish) => {
    if (await confirm(wish)) {
      remove.mutate({ params: { id: wish.id } });
    }
  };
};

/** The question `useDeleteWish` asks. */
export const DeleteWishDialog = ({
  confirm,
}: {
  readonly confirm: Confirm<OwnedWish>;
}) => (
  <ConfirmDeleteDialog
    confirm={confirm}
    description={m.wishes_delete_description()}
    title={(wish) => m.wishes_delete_title({ title: wish.title })}
  />
);
