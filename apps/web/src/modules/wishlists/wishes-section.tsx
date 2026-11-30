import { PlusIcon } from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { WishDialog } from "#/modules/wishlists/wish-dialog.tsx";
import { WishesList } from "#/modules/wishlists/wishes-list.tsx";

/** The Wishes of My Wishlist, and the floating button that adds one. */
export const WishesSection = ({
  wishlist,
}: {
  readonly wishlist: Wishlist;
}) => {
  const add = useResponsiveDialogController();

  const openAdd = async () => {
    await add.open();
  };

  return (
    <section aria-label={m.wishes_list()} className="flex flex-col gap-4">
      <WishesList onAdd={openAdd} wishlist={wishlist} />
      <Button
        aria-label={m.wishes_add()}
        className="bottom-above-tab-bar right-safe-5 fixed z-20 size-14 shadow-lg md:right-8 md:bottom-8 [&_svg:not([class*='size-'])]:size-6"
        onClick={openAdd}
        size="icon-lg"
      >
        <PlusIcon aria-hidden />
      </Button>
      <WishDialog controller={add} wish={null} wishlist={wishlist} />
    </section>
  );
};
