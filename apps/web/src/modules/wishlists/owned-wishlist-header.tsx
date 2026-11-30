import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { WishlistMenu } from "#/modules/wishlists/wishlist-menu.tsx";

/** The Owner's Wishlist: its name and currency, and the menu to change it. */
export const OwnedWishlistHeader = ({
  wishlist,
}: {
  readonly wishlist: Wishlist;
}) => (
  <header className="flex items-start justify-between gap-4">
    <div className="flex min-w-0 flex-col gap-1">
      <PageHeader title={wishlist.name} />
      <p className="text-muted-foreground text-sm">
        {m.wishlists_prices_in({ currency: wishlist.currency })}
      </p>
    </div>
    <WishlistMenu wishlist={wishlist} />
  </header>
);
