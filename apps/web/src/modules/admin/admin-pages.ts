import type {
  RegisteredRouter,
  StaticDataRouteOption,
} from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";
import { permissionsOf } from "@wishlist/contracts/auth/permissions";
import type { Permission } from "@wishlist/contracts/auth/permissions";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /**
     * The Permission a page of the Admin area requires (ADR 0003). Every
     * route under `/_authenticated/admin/` declares one; a test fails without.
     */
    readonly requiredPermission?: typeof Permission.Type;
  }
}

type RoutesById = RegisteredRouter["routesById"];

/** The id of the Admin area's layout route: renaming the route breaks the build. */
export const ADMIN_AREA = "/_authenticated/admin" satisfies keyof RoutesById;

const isAdminPage = (routeId: string): boolean =>
  routeId.startsWith(`${ADMIN_AREA}/`);

const holds = (
  user: typeof User.Type,
  permission: typeof Permission.Type | undefined
): boolean =>
  permission !== undefined && permissionsOf(user.role).has(permission);

/**
 * What the Admin area renders for `user` at `matches`: the page when they hold
 * the Permission of every Admin page among them, `forbidden` when they lack
 * one (a page that declares none is refused), `notFound` when no Admin page
 * matched, as at `/admin` itself.
 */
export const adminAccess = (
  user: typeof User.Type,
  matches: readonly {
    readonly routeId: string;
    readonly staticData: StaticDataRouteOption;
  }[]
): "open" | "forbidden" | "notFound" => {
  const pages = matches.filter(({ routeId }) => isAdminPage(routeId));

  if (pages.length === 0) {
    return "notFound";
  }

  return pages.every(({ staticData }) =>
    holds(user, staticData.requiredPermission)
  )
    ? "open"
    : "forbidden";
};

/**
 * The path of the first Admin page `user` may open, where the Admin link
 * leads, or `undefined` when they may open none and the link is hidden.
 */
export const adminPageFor = <
  R extends {
    readonly id: string;
    readonly fullPath: string;
    readonly options: { readonly staticData?: StaticDataRouteOption };
  },
>(
  user: typeof User.Type,
  routes: readonly R[]
): R["fullPath"] | undefined =>
  routes.find(
    ({ id, options }) =>
      isAdminPage(id) && holds(user, options.staticData?.requiredPermission)
  )?.fullPath;

/**
 * Every route of the app, each with its own type. `Object.values` would type
 * them `any`: `routesById` is an interface, which has no index signature.
 */
export const routesOf = (routesById: RoutesById) => {
  const isRouteId = (id: string): id is keyof RoutesById =>
    Object.hasOwn(routesById, id);

  return Object.keys(routesById).flatMap((id) =>
    isRouteId(id) ? [routesById[id]] : []
  );
};
