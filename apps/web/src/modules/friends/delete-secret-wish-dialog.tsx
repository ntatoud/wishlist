import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import type { FriendSecretWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { SecretWishReserved } from "@wishlist/contracts/wishlists/secret-wish";
import { m } from "@wishlist/i18n/messages";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { ConfirmDeleteDialog } from "#/modules/app/confirm-delete-dialog.tsx";
import {
  isStaleRefusal,
  refetchReservations,
  settleStaleRefusal,
} from "#/modules/friends/friend-wishes.ts";

const isSecretWishReserved = Schema.is(SecretWishReserved);

/**
 * Asks before deleting a Secret Wish I added. Refused while another Friend
 * holds its Reservation, or because the page is out of date, it closes with
 * a toast saying why, and the Wishlist is read again.
 */
export const DeleteSecretWishDialog = ({
  controller,
  ownerName,
  wish,
}: {
  readonly controller: AlertDialogController;
  readonly ownerName: string;
  readonly wish: typeof FriendSecretWish.Type;
}) => {
  const remove = useMutation(
    api.wishlists.deleteSecretWish.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isSecretWishReserved(error)) {
          controller.close();
          toast.error(m.friends_secret_wish_reserved_by_other());
          await refetchReservations(context);
        } else if (isStaleRefusal(error)) {
          controller.close();
          await settleStaleRefusal(error, context);
        } else {
          toast.error(m.friends_secret_wish_delete_failed());
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        controller.close();
        await refetchReservations(context);
      },
    })
  );

  return (
    <ConfirmDeleteDialog
      controller={controller}
      deleting={remove.isPending}
      description={m.friends_secret_wish_delete_description({
        name: ownerName,
      })}
      onDelete={() => {
        remove.mutate({ params: { id: wish.id } });
      }}
      title={m.wishes_delete_title({ title: wish.title })}
    />
  );
};
