import { Link } from "@tanstack/react-router";
import { LogOutIcon, ShieldIcon, UserIcon } from "lucide-react";

import type { User } from "@wishlist/contracts/auth/current-user";
import { m } from "@wishlist/i18n/messages";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@wishlist/ui/menu";

import { useSignOut } from "#/modules/auth/use-sign-out.ts";
import { WithRole } from "#/modules/auth/with-role.tsx";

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
            className="rounded-full"
            type="button"
          />
        }
      >
        <Avatar>
          <AvatarFallback>{user.displayName.slice(0, 1)}</AvatarFallback>
        </Avatar>
      </MenuTrigger>
      <MenuContent>
        <MenuItem render={<Link to="/account" />}>
          <UserIcon aria-hidden />
          {m.app_tab_account()}
        </MenuItem>
        <WithRole role="admin" user={user}>
          <MenuItem render={<Link to="/admin/users" />}>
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
