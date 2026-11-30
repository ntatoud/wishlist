import type { AnyRoute } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vite-plus/test";

import { getRouter } from "#/router.tsx";

// The route tree imports the API's handler, which reads the server's env as it
// loads. These tests only read the routes, and never call the API.
vi.mock(import("@wishlist/server/handler"), () => ({
  handler: vi.fn<() => never>(),
}));

const routes: readonly AnyRoute[] = Object.values(getRouter().routesById);

/**
 * A route renders a page when it has a component and no child route; the
 * root renders the 404 page.
 */
const rendersPage = (route: AnyRoute) => {
  const children: unknown = route.children;

  return (
    route.isRoot ||
    (route.options.component !== undefined &&
      Object.keys(children ?? {}).length === 0)
  );
};

describe("every route that renders a page", () => {
  it("titles the tab in its head", () => {
    const untitled = routes.flatMap((route): readonly string[] =>
      rendersPage(route) && route.options.head === undefined
        ? [String(route.id)]
        : []
    );

    expect(untitled).toStrictEqual([]);
  });
});
