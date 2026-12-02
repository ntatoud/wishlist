import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { FriendsPage } from "#/modules/friends/friends-page.tsx";

describe("the Friends page", () => {
  it("links to the User's Circles", async () => {
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async () => {
        await Promise.resolve();

        return Response.json([]);
      })
    );

    const root = createRootRoute({ component: Outlet });

    const router = createRouter({
      history: createMemoryHistory({ initialEntries: ["/friends"] }),
      routeTree: root.addChildren([
        createRoute({
          component: FriendsPage,
          getParentRoute: () => root,
          path: "/friends",
        }),
        createRoute({
          component: () => <p>Circles page</p>,
          getParentRoute: () => root,
          path: "/friends/circles",
        }),
      ]),
    });

    await render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    );

    await page.getByRole("link", { name: "Circles" }).click();

    await expect.element(page.getByText("Circles page")).toBeVisible();
  });
});
