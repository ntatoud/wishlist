import { useMutation } from "@tanstack/react-query";

import type { FriendSecretWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { orSubmitFailed } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import {
  isStaleRefusal,
  refetchReservations,
  settleStaleRefusal,
} from "#/modules/friends/friend-wishes.ts";
import { WishFormDialog } from "#/modules/wishlists/wish-form-dialog.tsx";
import type {
  WishFormSetup,
  WishSubmission,
} from "#/modules/wishlists/wish-form-dialog.tsx";

/** The Friend's Wishlist a Secret Wish is added to, and its Owner's name. */
export interface SecretWishTarget {
  readonly currency: string;
  readonly handle: string;
  readonly ownerName: string;
  readonly wishlistId: string;
}

type SecretWish = typeof FriendSecretWish.Type;

const useSecretWishMutation = (
  target: SecretWishTarget,
  controller: ResponsiveDialogController<SecretWish | null>
) => {
  const add = useMutation(
    api.wishlists.addSecretWish.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchReservations(context);
      },
    })
  );

  const edit = useMutation(
    api.wishlists.editSecretWish.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isStaleRefusal(error)) {
          controller.close();
          await settleStaleRefusal(error, context);
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchReservations(context);
      },
    })
  );

  const description = m.friends_secret_wish_add_description({
    name: target.ownerName,
  });

  // One branch picks the request, the choice and the words together.
  return (wish: SecretWish | null): WishFormSetup => {
    if (wish === null) {
      return {
        offerGiving: true,
        onSubmit: async ({ giving, payload }: WishSubmission) => {
          await orSubmitFailed(
            add.mutateAsync({
              params: { handle: target.handle, id: target.wishlistId },
              payload: { ...payload, reserve: giving },
            }),
            m.friends_secret_wish_add_failed()
          );
        },
        words: {
          description,
          submit: m.wishes_add_submit(),
          title: m.friends_secret_wish_add(),
        },
      };
    }

    return {
      offerGiving: false,
      onSubmit: async ({ payload }: WishSubmission) => {
        await orSubmitFailed(
          edit.mutateAsync({ params: { id: wish.id }, payload }),
          m.friends_secret_wish_edit_failed()
        );
      },
      words: {
        description,
        submit: m.wishes_edit_submit(),
        title: m.friends_secret_wish_edit_title(),
      },
    };
  };
};

/**
 * The form of a Secret Wish, in a dialog, or a sheet on a phone: opened with
 * `null`, it adds one to the Wishlist of `target`, with the choice of giving
 * it or leaving it free; opened with a Secret Wish, it edits that one. An
 * edit refused because the page is out of date closes it, and the Wishlist is
 * read again.
 */
export const SecretWishDialog = ({
  controller,
  target,
}: {
  readonly controller: ResponsiveDialogController<SecretWish | null>;
  readonly target: SecretWishTarget;
}) => {
  const setup = useSecretWishMutation(target, controller);

  return (
    <WishFormDialog
      controller={controller}
      currency={target.currency}
      setup={setup}
    />
  );
};
