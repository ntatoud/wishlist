import { LinkIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useId, useState } from "react";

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

import { DeleteWishDialog } from "#/modules/wishlists/delete-wish-dialog.tsx";
import { WishDialog } from "#/modules/wishlists/wish-dialog.tsx";
import {
  formatWishPrice,
  linkDomain,
} from "#/modules/wishlists/wish-display.ts";

/** A Wish of My Wishlist as a card: tapping it opens its actions, edit and delete. */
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
  // A link to an image that no longer loads shows no image, not a broken one.
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = wish.imageUrl !== null && !imageFailed;
  const edit = useResponsiveDialogController();
  const remove = useAlertDialogController();

  return (
    <li>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-labelledby={titleId}
              className="bg-card hover:bg-muted/50 focus-visible:ring-ring/30 flex h-full w-full flex-col overflow-hidden rounded-3xl border text-left transition-colors outline-none focus-visible:ring-3"
              type="button"
            />
          }
        >
          {showImage && (
            // Decorative: the title names the Wish. No referrer, so a site
            // that refuses images linked from elsewhere still serves it.
            <img
              alt=""
              className="bg-muted aspect-square w-full object-cover"
              loading="lazy"
              onError={() => {
                setImageFailed(true);
              }}
              referrerPolicy="no-referrer"
              src={wish.imageUrl ?? undefined}
            />
          )}
          <span className="flex flex-1 flex-col gap-3 p-4">
            <span
              className="line-clamp-3 leading-snug font-medium break-words"
              id={titleId}
            >
              {wish.title}
            </span>
            {wish.note !== null && (
              <span className="text-muted-foreground line-clamp-3 text-sm break-words whitespace-pre-line">
                {wish.note}
              </span>
            )}
            <span className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
              {wish.price !== null && (
                <span className="font-heading text-lg font-semibold tabular-nums">
                  {formatWishPrice(wish.price, wishlist.currency)}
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
          <MenuItem onSelect={async () => await edit.open()}>
            <PencilIcon aria-hidden />
            {m.wishes_edit()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <Trash2Icon aria-hidden />
            {m.wishes_delete()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <WishDialog controller={edit} wish={wish} wishlist={wishlist} />
      <DeleteWishDialog controller={remove} wish={wish} />
    </li>
  );
};
