import type { ReactNode } from "react";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { useConfirm } from "@wishlist/ui/alert-dialog";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { ArchiveWishDialog } from "#/modules/wishlists/archive-wish-dialog.tsx";
import {
  DeleteWishDialog,
  useDeleteWish,
} from "#/modules/wishlists/delete-wish-dialog.tsx";
import { OwnedWishlistHeader } from "#/modules/wishlists/owned-wishlist-header.tsx";
import type { WishActions } from "#/modules/wishlists/wish-card.tsx";
import { WishDialog } from "#/modules/wishlists/wish-dialog.tsx";
import { WishesSection } from "#/modules/wishlists/wishes-section.tsx";

/**
 * The Owner's Wishlist: its header, with `back` left of its name, and its
 * Wishes. One dialog of each kind serves every Wish, told which by its
 * payload: the header's button (on a wide screen) and the floating one (on a
 * phone) open the Wish form empty, a card's menu opens it, or the archive
 * and delete dialogs, for its Wish.
 */
export const OwnedWishlist = ({
  back,
  wishlist,
}: {
  /** A `BackButton` to the page above. */
  readonly back?: ReactNode;
  readonly wishlist: Wishlist;
}) => {
  const wishForm = useResponsiveDialogController<OwnedWish | null>();
  const archive = useResponsiveDialogController<OwnedWish>();
  const confirmDelete = useConfirm<OwnedWish>();
  const remove = useDeleteWish(confirmDelete);

  const actions: WishActions = {
    archive: async (wish) => {
      await archive.open({ payload: wish });
    },
    edit: async (wish) => {
      await wishForm.open({ payload: wish });
    },
    remove,
  };

  const openAdd = async () => {
    await wishForm.open({ payload: null });
  };

  return (
    <>
      <OwnedWishlistHeader back={back} onAdd={openAdd} wishlist={wishlist} />
      <WishesSection actions={actions} onAdd={openAdd} wishlist={wishlist} />
      <WishDialog controller={wishForm} wishlist={wishlist} />
      <ArchiveWishDialog controller={archive} />
      <DeleteWishDialog confirm={confirmDelete} />
    </>
  );
};
