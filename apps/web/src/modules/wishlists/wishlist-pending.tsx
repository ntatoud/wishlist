import { m } from "@wishlist/i18n/messages";
import { Skeleton } from "@wishlist/ui/skeleton";

/**
 * A Wishlist of the User's while it loads. The skeleton is hidden from a
 * screen reader, which hears the status instead.
 */
export const WishlistPending = () => (
  <>
    <output className="sr-only">{m.wishlists_loading()}</output>
    <Skeleton aria-hidden="true" className="h-9 w-1/2" />
  </>
);
