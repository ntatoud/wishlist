import { Link } from "@tanstack/react-router";
import { LogOutIcon, ShieldIcon, UserIcon } from "lucide-react";

import type { User } from "@wishlist/contracts/auth/current-user";
import { m } from "@wishlist/i18n/messages";
import { buttonVariants } from "@wishlist/ui/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@wishlist/ui/menu";

import { UserMark } from "#/modules/app/user-mark.tsx";
import { useSignOut } from "#/modules/auth/use-sign-out.ts";
import { WithRole } from "#/modules/auth/with-role.tsx";

// From the edge of the 40px button to its 32px avatar: the menu ends level with the avatar.
const AVATAR_INSET = 4;

/**
 * The avatar of the top bar, with Account, Admin for an Admin, and Sign out.
 */
export const AccountMenu = ({ user }: { readonly user: typeof User.Type }) => {
  const signOut = useSignOut();

  return (
    <Menu>
      <MenuTrigger
        render={
          <button
            aria-label={m.app_account_menu()}
            // Pulled out by the padding around the avatar, so the avatar lines up with the page's right edge.
            className={buttonVariants({
              className: "-mr-1",
              size: "icon-lg",
              variant: "ghost",
            })}
            type="button"
          />
        }
      >
        <UserMark
          displayName={user.displayName}
          pictureHash={null}
          userId={user.id}
        />
      </MenuTrigger>
      <MenuContent align="end" alignOffset={AVATAR_INSET}>
        <MenuItem render={<Link to="/account" />}>
          <UserIcon aria-hidden />
          {m.app_tab_account()}
        </MenuItem>
        <WithRole role="admin" user={user}>
          <MenuItem render={<Link to="/admin" />}>
            <ShieldIcon aria-hidden />
            {m.app_admin()}
          </MenuItem>
        </WithRole>
        <MenuSeparator />
        <MenuItem
          destructive
          onSelect={async () => {
            await signOut.mutateAsync({ payload: {} });
          }}
        >
          <LogOutIcon aria-hidden />
          {m.auth_sign_out()}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};
