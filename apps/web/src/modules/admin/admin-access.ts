import type {
  RegisteredRouter,
  StaticDataRouteOption,
} from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";
import type { Permission } from "@wishlist/contracts/auth/permissions";

import { hasPermission } from "#/modules/auth/has-permission.ts";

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

  return (
    page === undefined ||
    hasPermission(user, page.staticData.requiredPermission)
  );
};
