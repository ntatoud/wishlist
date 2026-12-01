import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { OwnedWishlistHeader } from "#/modules/wishlists/owned-wishlist-header.tsx";
import { WishDialog } from "#/modules/wishlists/wish-dialog.tsx";
import { WishesSection } from "#/modules/wishlists/wishes-section.tsx";

/**
 * The Owner's Wishlist: its header and its Wishes. The header's button (on a
 * wide screen) and the floating one (on a phone) open the same dialog.
 */
export const OwnedWishlist = ({
  wishlist,
}: {
  readonly wishlist: Wishlist;
}) => {
  const add = useResponsiveDialogController();

  const openAdd = async () => {
    await add.open();
  };

  return (
    <>
      <OwnedWishlistHeader onAdd={openAdd} wishlist={wishlist} />
      <WishesSection onAdd={openAdd} wishlist={wishlist} />
      <WishDialog controller={add} wish={null} wishlist={wishlist} />
    </>
  );
};
