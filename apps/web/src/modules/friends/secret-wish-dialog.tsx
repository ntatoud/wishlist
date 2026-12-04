import { useQueryClient } from "@tanstack/react-query";
import { Effect } from "effect";

import type { FriendSecretWish } from "@zenvie/contracts/wishlists/friend-wishlist";
import { SubmitFailedError } from "@zenvie/form";
import { m } from "@zenvie/i18n/messages";
import type { ResponsiveDialogController } from "@zenvie/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import {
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
  const client = useQueryClient();

  const refetch = Effect.promise(async () => {
    await refetchReservations({ client });
  });

  const description = m.friends_secret_wish_add_description({
    name: target.ownerName,
  });

  // One branch picks the request, the choice and the words together.
  return (wish: SecretWish | null): WishFormSetup => {
    if (wish === null) {
      return {
        offerGiving: true,
        onSubmit: async ({ giving, payload }: WishSubmission) => {
          await Effect.runPromise(
            api.wishlists.addSecretWish
              .effect({
                params: { handle: target.handle, id: target.wishlistId },
                payload: { ...payload, reserve: giving },
              })
              .pipe(
                Effect.tap(() => refetch),
                Effect.mapError(
                  (cause) =>
                    new SubmitFailedError(m.friends_secret_wish_add_failed(), {
                      cause,
                    })
                )
              )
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
        await Effect.runPromise(
          api.wishlists.editSecretWish
            .effect({ params: { id: wish.id }, payload })
            .pipe(
              Effect.tap(() => refetch),
              // Gone since the page was read: the dialog closes, a toast says
              // why, and the Wishlist is read again.
              Effect.tapErrorTag("WishNotFound", (refusal) =>
                Effect.promise(async () => {
                  controller.close();
                  await settleStaleRefusal(refusal, { client });
                })
              ),
              Effect.mapError(
                (cause) =>
                  new SubmitFailedError(m.friends_secret_wish_edit_failed(), {
                    cause,
                  })
              )
            )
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
