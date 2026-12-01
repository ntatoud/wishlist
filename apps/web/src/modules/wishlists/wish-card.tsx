import {
  ArchiveIcon,
  ExternalLinkIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useId } from "react";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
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

import { ArchiveWishDialog } from "#/modules/wishlists/archive-wish-dialog.tsx";
import { DeleteWishDialog } from "#/modules/wishlists/delete-wish-dialog.tsx";
import { WishCardBody } from "#/modules/wishlists/wish-card-body.tsx";
import { WishDialog } from "#/modules/wishlists/wish-dialog.tsx";

const WishCardTrigger = ({
  currency,
  wish,
}: {
  readonly currency: string;
  readonly wish: OwnedWish;
}) => {
  const titleId = useId();

  return (
    <MenuTrigger
      render={
        <button
          aria-labelledby={titleId}
          className="bg-card hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-ring/30 flex h-full w-full flex-col overflow-hidden rounded-2xl border text-left transition duration-150 ease-out outline-none focus-visible:ring-3 active:scale-98"
          type="button"
        />
      }
    >
      <WishCardBody
        currency={currency}
        linkable={false}
        titleId={titleId}
        wish={wish}
      />
    </MenuTrigger>
  );
};

const OpenLinkItem = ({ url }: { readonly url: string }) => (
  <>
    <MenuItem
      render={
        <a
          aria-label={m.wishes_open_link()}
          href={url}
          rel="noopener noreferrer"
          target="_blank"
        />
      }
    >
      <ExternalLinkIcon aria-hidden />
      {m.wishes_open_link()}
    </MenuItem>
    <MenuSeparator />
  </>
);

/** A Wish of My Wishlist as a card: tapping it opens its actions: open its link, edit, archive, delete. */
export const WishCard = ({
  wishlist,
  wish,
}: {
  readonly wishlist: Wishlist;
  readonly wish: OwnedWish;
}) => {
  // Each item opens its dialog, rendered outside the menu, through the
  // dialog's controller (ui-sdk: "Opening from a Menu Item").
  const edit = useResponsiveDialogController();
  const archive = useResponsiveDialogController();
  const remove = useAlertDialogController();

  return (
    <li>
      <Menu>
        <WishCardTrigger currency={wishlist.currency} wish={wish} />
        <MenuContent>
          {wish.url !== null && <OpenLinkItem url={wish.url} />}
          <MenuItem onSelect={async () => await edit.open()}>
            <PencilIcon aria-hidden />
            {m.wishes_edit()}
          </MenuItem>
          <MenuItem onSelect={async () => await archive.open()}>
            <ArchiveIcon aria-hidden />
            {m.wishes_archive()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <Trash2Icon aria-hidden />
            {m.wishes_delete()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <WishDialog controller={edit} wish={wish} wishlist={wishlist} />
      <ArchiveWishDialog controller={archive} wish={wish} />
      <DeleteWishDialog controller={remove} wish={wish} />
    </li>
  );
};
