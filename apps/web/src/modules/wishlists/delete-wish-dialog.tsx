import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { m } from "@wishlist/i18n/messages";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";

import { api } from "#/lib/api.ts";
import { ConfirmDialog } from "#/modules/app/confirm-dialog.tsx";
import { wishMutationOptions } from "#/modules/wishlists/wishlist-mutations.ts";

/** Asks before deleting the Wish, which its Owner never sees again. */
export const DeleteWishDialog = ({
  wish,
  controller,
}: {
  readonly wish: OwnedWish;
  readonly controller: AlertDialogController;
}) => (
  <ConfirmDialog
    confirm={m.wishes_delete()}
    controller={controller}
    description={m.wishes_delete_description()}
    mutation={api.wishlists.deleteWish.mutationOptions(
      wishMutationOptions(m.wishes_delete_failed(), () => {
        controller.close();
      })
    )}
    title={m.wishes_delete_title({ title: wish.title })}
    variables={{ params: { id: wish.id } }}
  />
);
