import { GiftIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";

const wishCount = (count: number): string => {
  if (count === 0) {
    return m.wishlists_wish_count_none();
  }

  if (count === 1) {
    return m.wishlists_wish_count_one();
  }

  return m.wishlists_wish_count_many({ count });
};

/** How many Wishes a Wishlist holds, on its row in a list of Wishlists. */
export const WishCountLine = ({ count }: { readonly count: number }) => (
  <span className="flex items-center gap-1.5">
    <GiftIcon aria-hidden className="size-3.5 shrink-0" />
    {wishCount(count)}
  </span>
);
