import { Link } from "@tanstack/react-router";
import { LogOutIcon, ShieldIcon, UserIcon } from "lucide-react";

import type { User } from "@wishlist/contracts/auth/current-user";
import type { Permission } from "@wishlist/contracts/auth/permissions";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@wishlist/ui/menu";

import { useSignOut } from "#/modules/auth/use-sign-out.ts";
import { WithPermission } from "#/modules/auth/with-permission.tsx";

/**
 * The avatar of the top bar, with Account, Admin when `user` holds
 * `adminPermission`, and Sign out.
 */
export const AccountMenu = ({
  adminPermission,
  user,
}: {
  readonly adminPermission: typeof Permission.Type | undefined;
  readonly user: typeof User.Type;
}) => {
  const signOut = useSignOut();

  return (
    <Menu>
      <MenuTrigger
        render={
          <button
            aria-label="Account menu"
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
          Account
        </MenuItem>
        <WithPermission permission={adminPermission} user={user}>
          <MenuItem render={<Link to="/admin/users" />}>
            <ShieldIcon aria-hidden />
            Admin
          </MenuItem>
        </WithPermission>
        <MenuSeparator />
        <MenuItem
          destructive
          onSelect={async () => {
            await signOut.mutateAsync({ payload: {} });
          }}
        >
          <LogOutIcon aria-hidden />
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};
