import { useMutation } from "@tanstack/react-query";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { m } from "@wishlist/i18n/messages";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { ConfirmDeleteDialog } from "#/modules/app/confirm-delete-dialog.tsx";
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
    <ConfirmDeleteDialog
      controller={controller}
      deleting={remove.isPending}
      description={m.wishes_delete_description()}
      onDelete={() => {
        remove.mutate({ params: { id: wish.id } });
      }}
      title={m.wishes_delete_title({ title: wish.title })}
    />
  );
};
