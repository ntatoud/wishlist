import type { User } from "@wishlist/contracts/auth/current-user";
import { permissionsOf } from "@wishlist/contracts/auth/permissions";
import type { Permission } from "@wishlist/contracts/auth/permissions";

/**
 * Whether `user` holds `permission`, from their Role (ADR 0003). No declared
 * Permission refuses, even an Admin. Outside React, as in a `beforeLoad`; in a
 * component, `useWithPermission` or `WithPermission`.
 */
export const hasPermission = (
  user: typeof User.Type,
  permission: typeof Permission.Type | undefined
): boolean =>
  permission !== undefined && permissionsOf(user.role).has(permission);
