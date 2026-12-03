import { useMutation } from "@tanstack/react-query";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { WishFormDialog } from "#/modules/wishlists/wish-form-dialog.tsx";
import type {
  WishFormSetup,
  WishSubmission,
} from "#/modules/wishlists/wish-form-dialog.tsx";
import { refetchWishes } from "#/modules/wishlists/wishlist-mutations.ts";

const useWishMutation = (wishlist: Wishlist) => {
  const add = useMutation(
    api.wishlists.addWish.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishes(context);
      },
    })
  );

  const edit = useMutation(
    api.wishlists.editWish.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishes(context);
      },
    })
  );

  return (wish: OwnedWish | null): WishFormSetup => {
    if (wish === null) {
      return {
        offerGiving: false,
        onSubmit: async ({ payload }: WishSubmission) => {
          await orSubmitFailed(
            add.mutateAsync({ params: { id: wishlist.id }, payload }),
            m.wishes_add_failed()
          );
        },
        words: { submit: m.wishes_add_submit(), title: m.wishes_add_title() },
      };
    }

    return {
      offerGiving: false,
      onSubmit: async ({ payload }: WishSubmission) => {
        await orSubmitFailed(
          edit.mutateAsync({ params: { id: wish.id }, payload }),
          m.wishes_edit_failed()
        );
      },
      words: { submit: m.wishes_edit_submit(), title: m.wishes_edit_title() },
    };
  };
};

/**
 * The form of a Wish, in a dialog, or a sheet on a phone: opened with `null`,
 * it adds a Wish to `wishlist`; opened with a Wish, it edits that Wish.
 */
export const WishDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController<OwnedWish | null>;
}) => {
  const setup = useWishMutation(wishlist);

  return (
    <WishFormDialog
      controller={controller}
      currency={wishlist.currency}
      setup={setup}
    />
  );
};
