import { CoinsIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { useAlertDialogController } from "@wishlist/ui/alert-dialog";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@wishlist/ui/menu";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { CurrencyDialog } from "#/modules/wishlists/currency-dialog.tsx";
import { DeleteDialog } from "#/modules/wishlists/delete-dialog.tsx";
import { RenameDialog } from "#/modules/wishlists/rename-dialog.tsx";

/** Rename, change the currency of, and delete the Wishlist. */
export const WishlistMenu = ({ wishlist }: { readonly wishlist: Wishlist }) => {
  // Each item opens its dialog, rendered outside the menu, through the
  // dialog's controller (ui-sdk: "Opening from a Menu Item").
  const rename = useResponsiveDialogController();
  const currency = useResponsiveDialogController();
  const remove = useAlertDialogController();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-label={m.wishlists_menu()}
              className="hover:bg-muted rounded-full p-2"
              type="button"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={async () => await rename.open()}>
            <PencilIcon aria-hidden />
            {m.wishlists_rename()}
          </MenuItem>
          <MenuItem onSelect={async () => await currency.open()}>
            <CoinsIcon aria-hidden />
            {m.wishlists_change_currency()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <Trash2Icon aria-hidden />
            {m.wishlists_delete()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <RenameDialog controller={rename} wishlist={wishlist} />
      <CurrencyDialog controller={currency} wishlist={wishlist} />
      <DeleteDialog controller={remove} wishlist={wishlist} />
    </>
  );
};
