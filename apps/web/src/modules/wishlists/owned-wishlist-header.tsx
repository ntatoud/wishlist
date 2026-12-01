import { PlusIcon } from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { WishlistMenu } from "#/modules/wishlists/wishlist-menu.tsx";

/**
 * The Owner's Wishlist: its name and currency, the menu to change it and, on a
 * wide screen, the button that adds a Wish (a phone has the floating one).
 */
export const OwnedWishlistHeader = ({
  wishlist,
  onAdd,
}: {
  readonly wishlist: Wishlist;
  readonly onAdd: () => Promise<void>;
}) => (
  <header className="flex items-start justify-between gap-4">
    <div className="flex min-w-0 flex-col gap-1">
      <PageHeader title={wishlist.name} />
      <p className="text-muted-foreground text-sm">
        {m.wishlists_prices_in({ currency: wishlist.currency })}
      </p>
    </div>
    <div className="flex shrink-0 items-center gap-2">
      <WishlistMenu wishlist={wishlist} />
      <Button className="hidden md:inline-flex" onClick={onAdd}>
        <PlusIcon aria-hidden data-icon="inline-start" />
        {m.wishes_add()}
      </Button>
    </div>
  </header>
);
