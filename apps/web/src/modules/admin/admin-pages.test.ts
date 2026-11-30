import { describe, expect, it, vi } from "vite-plus/test";

import {
  ADMIN_AREA,
  adminPageFor,
  mayOpenAdminPage,
  routesOf,
} from "#/modules/admin/admin-pages.ts";
import { getRouter } from "#/router.tsx";

// The route tree imports the API's handler, which reads the server's env as it
// loads. These tests only read the routes, and never call the API.
vi.mock(import("@wishlist/server/handler"), () => ({ handler: vi.fn() }));

const admin = {
  displayName: "Admin",
  id: "0196f0c4-0000-7000-8000-000000000001",
  role: "admin" as const,
};

const user = {
  displayName: "User",
  id: "0196f0c4-0000-7000-8000-000000000002",
  role: null,
};

const router = getRouter();
const routes = routesOf(router.routesById);

describe("the pages of the Admin area", () => {
  it("each declare the Permission they require", () => {
    const undeclared = routes
      .filter(({ id }) => id.startsWith(`${ADMIN_AREA}/`))
      .filter(
        ({ options }) => options.staticData?.requiredPermission === undefined
      )
      .map(({ id }) => id);

    expect(undeclared).toStrictEqual([]);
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
  it("leads an Admin to Users", () => {
    expect(adminPageFor(admin, routes)).toBe("/admin/users");
  });

  it("is not there for a User without a Role", () => {
    expect(adminPageFor(user, routes)).toBeUndefined();
  });
});
