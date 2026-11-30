import { PlusIcon } from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@wishlist/ui/tabs";

import { HistoryList } from "#/modules/wishlists/history-list.tsx";
import { WishDialog } from "#/modules/wishlists/wish-dialog.tsx";
import { WishesList } from "#/modules/wishlists/wishes-list.tsx";

/**
 * My Wishlist's two tabs: its Wishes, with the floating button that adds one,
 * and its History of archived Wishes. A panel mounts only while its tab is
 * selected, so History loads when the Owner opens it.
 */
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
    <Tabs defaultValue="wishes">
      <TabsList aria-label={m.wishes_tabs_label()}>
        <TabsTab value="wishes">{m.wishes_tab_wishes()}</TabsTab>
        <TabsTab value="history">{m.wishes_tab_history()}</TabsTab>
      </TabsList>
      <TabsPanel className="flex flex-col gap-4" value="wishes">
        <WishesList onAdd={openAdd} wishlist={wishlist} />
        <Button
          aria-label={m.wishes_add()}
          className="bottom-above-tab-bar right-safe-5 fixed z-20 size-14 shadow-lg md:right-8 md:bottom-8 [&_svg:not([class*='size-'])]:size-6"
          onClick={openAdd}
          size="icon-lg"
        >
          <PlusIcon aria-hidden />
        </Button>
      </TabsPanel>
      <TabsPanel className="flex flex-col gap-4" value="history">
        <HistoryList wishlist={wishlist} />
      </TabsPanel>
      <WishDialog controller={add} wish={null} wishlist={wishlist} />
    </Tabs>
  );
};
