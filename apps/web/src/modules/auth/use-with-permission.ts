import type { User } from "@wishlist/contracts/auth/current-user";
import type { Permission } from "@wishlist/contracts/auth/permissions";

import { hasPermission } from "#/modules/auth/has-permission.ts";

/** Whether `user` holds `permission`; none declared refuses, even an Admin. */
export const useWithPermission = (
  user: typeof User.Type,
  permission: typeof Permission.Type | undefined
): boolean => hasPermission(user, permission);
