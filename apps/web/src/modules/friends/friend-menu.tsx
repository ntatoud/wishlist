import { CircleDashedIcon, EllipsisIcon, UserMinusIcon } from "lucide-react";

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

import { FriendCirclesDialog } from "#/modules/friends/friend-circles-dialog.tsx";
import { RemoveFriendDialog } from "#/modules/friends/remove-friend-dialog.tsx";
import type { RemovedFriend } from "#/modules/friends/remove-friend-dialog.tsx";

// From the edge of the 36px icon button to its 16px dots: the menu ends level with the dots, not the padding.
const DOTS_INSET = 10;

/** What the User may do with a Friend: choose their Circles, or remove them behind a warning. */
export const FriendMenu = ({
  edge = false,
  friend,
  onRemoved,
}: {
  /** At the end of a row on the page's edge: the dots, not the button's padding, line up with the edge, and so does the menu. */
  readonly edge?: boolean;
  readonly friend: RemovedFriend;
  readonly onRemoved?: (() => Promise<void>) | undefined;
}) => {
  // Each item opens its dialog, rendered outside the menu, through the
  // dialog's controller (ui-sdk: "Opening from a Menu Item").
  const circles = useResponsiveDialogController();
  const remove = useAlertDialogController();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-label={m.friends_menu({ name: friend.displayName })}
              className={buttonVariants({
                className: edge ? "-mr-2.5" : undefined,
                size: "icon",
                variant: "ghost",
              })}
              type="button"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </MenuTrigger>
        <MenuContent align="end" alignOffset={edge ? DOTS_INSET : 0}>
          <MenuItem onSelect={async () => await circles.open()}>
            <CircleDashedIcon aria-hidden />
            {m.friends_circles()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <UserMinusIcon aria-hidden />
            {m.friends_remove()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <FriendCirclesDialog controller={circles} friend={friend} />
      <RemoveFriendDialog
        controller={remove}
        friend={friend}
        onRemoved={onRemoved}
      />
    </>
  );
};
