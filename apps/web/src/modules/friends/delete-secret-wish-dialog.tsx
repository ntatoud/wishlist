import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import type { FriendSecretWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { SecretWishReserved } from "@wishlist/contracts/wishlists/secret-wish";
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
    <AlertDialog controller={controller}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {m.wishes_delete_title({ title: wish.title })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {m.friends_secret_wish_delete_description({ name: ownerName })}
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
