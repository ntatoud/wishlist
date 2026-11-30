import type {
  RegisteredRouter,
  StaticDataRouteOption,
} from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";
import { permissionsOf } from "@wishlist/contracts/auth/permissions";
import type { Permission } from "@wishlist/contracts/auth/permissions";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /** The Permission an Admin page requires (ADR 0003); a test fails without. */
    readonly requiredPermission?: typeof Permission.Type;
  }
}

type RouteId = keyof RegisteredRouter["routesById"];

export const ADMIN_AREA = "/_authenticated/admin" satisfies RouteId;
export const USERS_PAGE = "/_authenticated/admin/users" satisfies RouteId;

/** A page under the Admin area; its index only redirects, so it is none. */
export const isAdminPage = (routeId: string): boolean =>
  routeId.startsWith(`${ADMIN_AREA}/`) && routeId !== `${ADMIN_AREA}/`;

/** Whether `user` holds `permission`; none declared refuses, even an Admin. */
export const holds = (
  user: typeof User.Type,
  permission: typeof Permission.Type | undefined
): boolean =>
  permission !== undefined && permissionsOf(user.role).has(permission);

/** Whether `user` holds the Permission of the deepest Admin page of `matches`. */
export const mayOpenAdminPage = (
  user: typeof User.Type,
  matches: readonly {
    readonly routeId: string;
    readonly staticData: StaticDataRouteOption;
  }[]
): boolean => {
  const pages = matches.filter(({ routeId }) => isAdminPage(routeId));
  const page = pages.at(-1);

  return page === undefined || holds(user, page.staticData.requiredPermission);
};
