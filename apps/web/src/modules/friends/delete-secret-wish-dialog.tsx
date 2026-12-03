import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import type { FriendSecretWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { SecretWishReserved } from "@wishlist/contracts/wishlists/secret-wish";
import { m } from "@wishlist/i18n/messages";
import type { Confirm } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { ConfirmDeleteDialog } from "#/modules/app/confirm-delete-dialog.tsx";
import {
  isStaleRefusal,
  refetchReservations,
  settleStaleRefusal,
} from "#/modules/friends/friend-wishes.ts";

type SecretWish = typeof FriendSecretWish.Type;

const isSecretWishReserved = Schema.is(SecretWishReserved);

/**
 * Asks `confirm` before deleting a Secret Wish I added, and deletes it on
 * yes. Refused while another Friend holds its Reservation, or because the
 * page is out of date, a toast says why, and the Wishlist is read again.
 */
export const useDeleteSecretWish = (confirm: Confirm<SecretWish>) => {
  const remove = useMutation(
    api.wishlists.deleteSecretWish.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isSecretWishReserved(error)) {
          toast.error(m.friends_secret_wish_reserved_by_other());
          await refetchReservations(context);
        } else if (isStaleRefusal(error)) {
          await settleStaleRefusal(error, context);
        } else {
          toast.error(m.friends_secret_wish_delete_failed());
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchReservations(context);
      },
    })
  );

  return async (wish: SecretWish) => {
    if (await confirm(wish)) {
      remove.mutate({ params: { id: wish.id } });
    }
  };
};

/** The question `useDeleteSecretWish` asks, of a Secret Wish on the Wishlist of `ownerName`. */
export const DeleteSecretWishDialog = ({
  confirm,
  ownerName,
}: {
  readonly confirm: Confirm<SecretWish>;
  readonly ownerName: string;
}) => (
  <ConfirmDeleteDialog
    confirm={confirm}
    description={m.friends_secret_wish_delete_description({ name: ownerName })}
    title={(wish) => m.wishes_delete_title({ title: wish.title })}
  />
);
