import { useMutation } from "@tanstack/react-query";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { WishFormDialog } from "#/modules/wishlists/wish-form-dialog.tsx";
import type { WishSubmission } from "#/modules/wishlists/wish-form-dialog.tsx";
import { refetchWishes } from "#/modules/wishlists/wishlist-mutations.ts";

const useWishMutation = (wishlist: Wishlist, wish: OwnedWish | null) => {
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

  return async ({ payload }: WishSubmission) => {
    await (wish === null
      ? orSubmitFailed(
          add.mutateAsync({ params: { id: wishlist.id }, payload }),
          m.wishes_add_failed()
        )
      : orSubmitFailed(
          edit.mutateAsync({ params: { id: wish.id }, payload }),
          m.wishes_edit_failed()
        ));
  };
};

/**
 * The form of a Wish, in a dialog, or a sheet on a phone: it adds a Wish to `wishlist` when `wish`
 * is `null`, and edits `wish` otherwise.
 */
export const WishDialog = ({
  wishlist,
  wish,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly wish: OwnedWish | null;
  readonly controller: ResponsiveDialogController;
}) => {
  const submit = useWishMutation(wishlist, wish);

  return (
    <WishFormDialog
      controller={controller}
      currency={wishlist.currency}
      offerGiving={false}
      onSubmit={submit}
      wish={wish}
      words={
        wish === null
          ? { submit: m.wishes_add_submit(), title: m.wishes_add_title() }
          : { submit: m.wishes_edit_submit(), title: m.wishes_edit_title() }
      }
    />
  );
};
