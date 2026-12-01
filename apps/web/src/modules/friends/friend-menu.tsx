import { EllipsisIcon, UserMinusIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import { useAlertDialogController } from "@wishlist/ui/alert-dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@wishlist/ui/menu";

import { RemoveFriendDialog } from "#/modules/friends/remove-friend-dialog.tsx";
import type { RemovedFriend } from "#/modules/friends/remove-friend-dialog.tsx";

const stay = async () => {
  await Promise.resolve();
};

/** What the User may do with a Friend: remove them, behind a warning. */
export const FriendMenu = ({
  friend,
  onRemoved = stay,
}: {
  readonly friend: RemovedFriend;
  readonly onRemoved?: () => Promise<void>;
}) => {
  // The item opens its dialog, rendered outside the menu, through the
  // dialog's controller (ui-sdk: "Opening from a Menu Item").
  const remove = useAlertDialogController();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-label={m.friends_menu({ name: friend.displayName })}
              className="hover:bg-muted rounded-full p-2"
              type="button"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </MenuTrigger>
        <MenuContent>
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <UserMinusIcon aria-hidden />
            {m.friends_remove()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <RemoveFriendDialog
        controller={remove}
        friend={friend}
        onRemoved={onRemoved}
      />
    </>
  );
};
