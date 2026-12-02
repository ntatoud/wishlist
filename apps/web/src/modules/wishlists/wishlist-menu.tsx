import {
  CalendarIcon,
  CoinsIcon,
  EllipsisIcon,
  PencilIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { useAlertDialogController } from "@wishlist/ui/alert-dialog";
import { buttonVariants } from "@wishlist/ui/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@wishlist/ui/menu";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { AudienceDialog } from "#/modules/wishlists/audience-dialog.tsx";
import { CurrencyDialog } from "#/modules/wishlists/currency-dialog.tsx";
import { DeleteDialog } from "#/modules/wishlists/delete-dialog.tsx";
import { EventDateDialog } from "#/modules/wishlists/event-date-dialog.tsx";
import { RenameDialog } from "#/modules/wishlists/rename-dialog.tsx";

// From the edge of the 36px icon button to its 16px dots: the menu ends level with the dots, not the padding.
const DOTS_INSET = 10;

/**
 * Rename, set the event date of, change the currency of, choose who sees, and
 * delete the Wishlist.
 */
export const WishlistMenu = ({ wishlist }: { readonly wishlist: Wishlist }) => {
  // Each item opens its dialog, rendered outside the menu, through the
  // dialog's controller (ui-sdk: "Opening from a Menu Item").
  const rename = useResponsiveDialogController();
  const eventDate = useResponsiveDialogController();
  const currency = useResponsiveDialogController();
  const audience = useResponsiveDialogController();
  const remove = useAlertDialogController();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-label={m.wishlists_menu()}
              // On a phone the menu ends the header row: its dots, not the button's padding, line up with the
              // page's edge, and so does the menu. From `md`, Add a Wish comes after it.
              className={buttonVariants({
                className: "-mr-2.5 md:mr-0",
                size: "icon",
                variant: "ghost",
              })}
              type="button"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </MenuTrigger>
        <MenuContent align="end" alignOffset={DOTS_INSET}>
          <MenuItem onSelect={async () => await rename.open()}>
            <PencilIcon aria-hidden />
            {m.wishlists_rename()}
          </MenuItem>
          <MenuItem onSelect={async () => await eventDate.open()}>
            <CalendarIcon aria-hidden />
            {m.wishlists_event_date()}
          </MenuItem>
          <MenuItem onSelect={async () => await currency.open()}>
            <CoinsIcon aria-hidden />
            {m.wishlists_change_currency()}
          </MenuItem>
          <MenuItem onSelect={async () => await audience.open()}>
            <UsersIcon aria-hidden />
            {m.wishlists_audience_label()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <Trash2Icon aria-hidden />
            {m.wishlists_delete()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <RenameDialog controller={rename} wishlist={wishlist} />
      <EventDateDialog controller={eventDate} wishlist={wishlist} />
      <CurrencyDialog controller={currency} wishlist={wishlist} />
      <AudienceDialog controller={audience} wishlist={wishlist} />
      <DeleteDialog controller={remove} wishlist={wishlist} />
    </>
  );
};
