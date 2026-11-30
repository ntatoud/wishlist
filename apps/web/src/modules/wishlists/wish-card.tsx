import {
  ArchiveIcon,
  ExternalLinkIcon,
  LinkIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useId } from "react";

import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { formatPrice } from "@wishlist/i18n/format";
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
import { WishDialog } from "#/modules/wishlists/wish-dialog.tsx";
import { linkDomain } from "#/modules/wishlists/wish-display.ts";
import { WishImage } from "#/modules/wishlists/wish-image.tsx";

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
  const titleId = useId();
  const edit = useResponsiveDialogController();
  const archive = useResponsiveDialogController();
  const remove = useAlertDialogController();

  return (
    <li>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-labelledby={titleId}
              className="bg-card hover:border-foreground/20 focus-visible:ring-ring/30 flex h-full w-full flex-col overflow-hidden rounded-2xl border text-left transition-colors outline-none focus-visible:ring-3"
              type="button"
            />
          }
        >
          <WishImage url={wish.imageUrl} />
          <span className="flex flex-1 flex-col gap-1 p-3">
            <span
              className="line-clamp-2 text-sm leading-snug font-medium break-words"
              id={titleId}
            >
              {wish.title}
            </span>
            {wish.note !== null && (
              <span className="text-muted-foreground line-clamp-1 text-xs break-words">
                {wish.note}
              </span>
            )}
            <span className="mt-auto flex min-w-0 flex-col gap-0.5 pt-2">
              {wish.price !== null && (
                <span className="font-heading font-semibold tabular-nums">
                  {formatPrice(wish.price, wishlist.currency)}
                </span>
              )}
              {wish.url !== null && (
                <span className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
                  <LinkIcon aria-hidden className="size-3 shrink-0" />
                  <span className="truncate">{linkDomain(wish.url)}</span>
                </span>
              )}
            </span>
          </span>
        </MenuTrigger>
        <MenuContent>
          {wish.url !== null && (
            <>
              <MenuItem
                render={
                  <a
                    aria-label={m.wishes_open_link()}
                    href={wish.url}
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
          )}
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
