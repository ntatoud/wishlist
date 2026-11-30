import { describe, expect, it, vi } from "vite-plus/test";

import {
  ADMIN_AREA,
  isAdminPage,
  mayOpenAdminPage,
  USERS_PAGE,
} from "#/modules/admin/admin-pages.ts";
import { hasPermission } from "#/modules/auth/has-permission.ts";
import { getRouter } from "#/router.tsx";

// The route tree imports the API's handler, which reads the server's env as it
// loads. These tests only read the routes, and never call the API.
vi.mock(import("@wishlist/server/handler"), () => ({
  handler: vi.fn<() => never>(),
}));

const admin = {
  displayName: "Admin",
  email: "admin@wishlist.dev",
  id: "0196f0c4-0000-7000-8000-000000000001",
  role: "admin" as const,
};

const user = {
  displayName: "User",
  email: "user@wishlist.dev",
  id: "0196f0c4-0000-7000-8000-000000000002",
  role: null,
};

const router = getRouter();

describe("the pages of the Admin area", () => {
  it("each declare the Permission they require", () => {
    const { routesById } = router;

    const isRouteId = (id: string): id is keyof typeof routesById =>
      Object.hasOwn(routesById, id);

    const undeclared = Object.keys(routesById)
      .filter(isRouteId)
      .filter(
        (id) =>
          isAdminPage(id) &&
          routesById[id].options.staticData?.requiredPermission === undefined
      );

    expect(undeclared).toStrictEqual([]);
  });

  // The Admin link reads the Permission of Users alone (use-admin-permission.ts).
  // A second page must make it check every page's Permission (ADR 0003).
  it("are Users alone, the page the Admin link checks", () => {
    expect(Object.keys(router.routesById).filter(isAdminPage)).toStrictEqual([
      USERS_PAGE,
    ]);
  });
});

describe("opening a page of the Admin area", () => {
  it("lets an Admin open Users", () => {
    expect(
      mayOpenAdminPage(admin, router.matchRoutes("/admin/users"))
    ).toBeTruthy();
  });

  it("refuses Users to a User without a Role", () => {
    expect(
      mayOpenAdminPage(user, router.matchRoutes("/admin/users"))
    ).toBeFalsy();
  });

  it("refuses a page that declares no Permission, even to an Admin", () => {
    const matches = [
      { routeId: ADMIN_AREA, staticData: {} },
      { routeId: `${ADMIN_AREA}/undeclared`, staticData: {} },
    ];

    expect(mayOpenAdminPage(admin, matches)).toBeFalsy();
  });
});

describe("the Admin link", () => {
  const usersPermission =
    router.routesById[USERS_PAGE].options.staticData?.requiredPermission;

  it("shows for an Admin, who holds the Permission of Users", () => {
    expect(hasPermission(admin, usersPermission)).toBeTruthy();
  });

  it("is not there for a User without a Role", () => {
    expect(hasPermission(user, usersPermission)).toBeFalsy();
  });

  it("is not there, even for an Admin, without a declared Permission", () => {
    expect(hasPermission(admin, undefined)).toBeFalsy();
  });
});
