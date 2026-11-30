import { CoinsIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@wishlist/ui/menu";

import { CurrencyDialog } from "#/modules/wishlists/currency-dialog.tsx";
import { DeleteDialog } from "#/modules/wishlists/delete-dialog.tsx";
import { RenameDialog } from "#/modules/wishlists/rename-dialog.tsx";

type Action = "rename" | "currency" | "delete";

/** Rename, change the currency of, and delete the Wishlist. */
export const WishlistMenu = ({ wishlist }: { readonly wishlist: Wishlist }) => {
  const [action, setAction] = useState<Action | null>(null);

  const openChange = (opened: Action) => (open: boolean) => {
    setAction(open ? opened : null);
  };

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
          <MenuItem
            onSelect={() => {
              setAction("rename");
            }}
          >
            <PencilIcon aria-hidden />
            {m.wishlists_rename()}
          </MenuItem>
          <MenuItem
            onSelect={() => {
              setAction("currency");
            }}
          >
            <CoinsIcon aria-hidden />
            {m.wishlists_change_currency()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem
            destructive
            onSelect={() => {
              setAction("delete");
            }}
          >
            <Trash2Icon aria-hidden />
            {m.wishlists_delete()}
          </MenuItem>
        </MenuContent>
      </Menu>
      {action === "rename" && (
        <RenameDialog
          onOpenChange={openChange("rename")}
          open
          wishlist={wishlist}
        />
      )}
      {action === "currency" && (
        <CurrencyDialog
          onOpenChange={openChange("currency")}
          open
          wishlist={wishlist}
        />
      )}
      {action === "delete" && (
        <DeleteDialog
          onOpenChange={openChange("delete")}
          open
          wishlist={wishlist}
        />
      )}
    </>
  );
};
