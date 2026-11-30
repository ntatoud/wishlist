import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";

/** What a dialog that changes the Wishlist takes from `WishlistMenu`. */
export interface WishlistDialogProps {
  readonly wishlist: Wishlist;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}
