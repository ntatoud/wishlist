import { describe, expect, it, vi } from "vite-plus/test";

import {
  ADMIN_AREA,
  isAdminPage,
  mayOpenAdminPage,
  USERS_PAGE,
} from "#/modules/admin/admin-access.ts";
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
  handle: "admin",
  id: "0196f0c4-0000-7000-8000-000000000001",
  role: "admin" as const,
};

const user = {
  displayName: "User",
  email: "user@wishlist.dev",
  handle: "user",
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

  // The Admin link checks `users:list`, the Permission of Users
  // (account-menu.tsx, account-page.tsx). A second page, or another Permission
  // on Users, must change what the link checks (ADR 0003).
  it("are Users alone, behind users:list, which the Admin link checks", () => {
    expect(Object.keys(router.routesById).filter(isAdminPage)).toStrictEqual([
      USERS_PAGE,
    ]);
    expect(
      router.routesById[USERS_PAGE].options.staticData?.requiredPermission
    ).toBe("users:list");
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

describe("checking a Permission", () => {
  it("grants users:list to an Admin", () => {
    expect(hasPermission(admin, "users:list")).toBeTruthy();
  });

  it("refuses users:list to a User without a Role", () => {
    expect(hasPermission(user, "users:list")).toBeFalsy();
  });

  it("refuses an undeclared Permission, even to an Admin", () => {
    expect(hasPermission(admin, undefined)).toBeFalsy();
  });
});
