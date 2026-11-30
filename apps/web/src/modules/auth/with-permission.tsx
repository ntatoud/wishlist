import type { ReactElement } from "react";

import type { User } from "@wishlist/contracts/auth/current-user";
import type { Permission } from "@wishlist/contracts/auth/permissions";

import { useWithPermission } from "#/modules/auth/use-with-permission.ts";

/**
 * Renders `children`, one element, only when `user` holds `permission`; none
 * declared renders nothing, even for an Admin. It hides UI: the server and the
 * page's guard still enforce the Permission.
 */
export const WithPermission = ({
  children,
  permission,
  user,
}: {
  readonly children: ReactElement;
  readonly permission: typeof Permission.Type | undefined;
  readonly user: typeof User.Type;
}) => (useWithPermission(user, permission) ? children : null);
