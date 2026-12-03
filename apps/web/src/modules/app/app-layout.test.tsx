import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { AppLayout } from "#/modules/app/app-layout.tsx";

const ada = {
  displayName: "Ada Lovelace",
  email: "ada@example.com",
  handle: "ada",
  id: "0196f0c4-0000-7000-8000-000000000001",
  role: null,
};

/** An Admin: her Role grants `users:list`, the Permission of Admin. */
const grace = {
  displayName: "Grace Hopper",
  email: "grace@example.com",
  handle: "grace",
  id: "0196f0c4-0000-7000-8000-000000000002",
  role: "admin" as const,
};

const PAGES = [
  { heading: "My Wishlists page", path: "/" },
  { heading: "Friends page", path: "/friends" },
  { heading: "Reserved page", path: "/reserved" },
  { heading: "Account page", path: "/account" },
] as const;

/** The layout around a page per tab, opened on `path`. */
const renderAt = async (
  path: string,
  {
    user = ada,
    christmas = false,
  }: {
    readonly user?: typeof ada | typeof grace;
    readonly christmas?: boolean;
  } = {}
) => {
  const rootRoute = createRootRoute({
    beforeLoad: () => ({ featureFlags: { "christmas-theme": christmas } }),
    component: () => (
      <AppLayout user={user}>
        <Outlet />
      </AppLayout>
    ),
  });

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [path] }),
    routeTree: rootRoute.addChildren([
      ...PAGES.map(({ heading, path: pagePath }) =>
        createRoute({
          component: () => <h1>{heading}</h1>,
          getParentRoute: () => rootRoute,
          path: pagePath,
        })
      ),
      createRoute({
        component: () => <h1>One Wishlist page</h1>,
        getParentRoute: () => rootRoute,
        path: "/wishlists/$id",
      }),
    ]),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );

  return router;
};

const PHONE = { height: 800, width: 390 };
const DESKTOP = { height: 800, width: 1280 };

describe("on a phone", () => {
  it("shows a bottom tab per page, and no top bar", async () => {
    await page.viewport(PHONE.width, PHONE.height);
    await renderAt("/");

    const tabs = page.getByRole("navigation", { name: "Tabs" });

    await expect.element(tabs).toBeVisible();
    await expect
      .element(
        page.getByRole("navigation", { includeHidden: true, name: "Main" })
      )
      .not.toBeVisible();

    const hrefs = tabs
      .getByRole("link")
      .elements()
      .map((link) => [link.textContent, link.getAttribute("href")]);

    expect(hrefs).toStrictEqual([
      ["My Wishlists", "/"],
      ["Friends", "/friends"],
      ["Reserved", "/reserved"],
      ["Account", "/account"],
    ]);
  });

  it.each(PAGES)("marks the tab of $path as current", async ({ path }) => {
    await page.viewport(PHONE.width, PHONE.height);
    await renderAt(path);

    const current = page
      .getByRole("navigation", { name: "Tabs" })
      .getByRole("link")
      .elements()
      .filter((link) => link.getAttribute("aria-current") === "page")
      .map((link) => link.getAttribute("href"));

    expect(current).toStrictEqual([path]);
  });

  it("marks My Wishlists as current on one of my Wishlists", async () => {
    await page.viewport(PHONE.width, PHONE.height);
    await renderAt("/wishlists/0196f0c4-0000-7000-8000-00000000000a");

    const current = page
      .getByRole("navigation", { name: "Tabs" })
      .getByRole("link")
      .elements()
      .filter((link) => link.getAttribute("aria-current") === "page")
      .map((link) => link.getAttribute("href"));

    expect(current).toStrictEqual(["/"]);
  });

  it("shows the User's mark in the Account tab", async () => {
    await page.viewport(PHONE.width, PHONE.height);
    await renderAt("/");

    const mark = page
      .getByRole("navigation", { name: "Tabs" })
      .getByRole("link", { name: "Account" })
      .getByRole("presentation");

    await expect.element(mark).toBeVisible();
  });

  it("opens the page of a tab", async () => {
    await page.viewport(PHONE.width, PHONE.height);
    await renderAt("/");

    const tabs = page.getByRole("navigation", { name: "Tabs" });
    await tabs.getByRole("link", { name: "Reserved" }).click();

    await expect
      .element(page.getByRole("heading", { name: "Reserved page" }))
      .toBeVisible();
    await expect
      .element(tabs.getByRole("link", { name: "Reserved" }))
      .toHaveAttribute("aria-current", "page");
  });
});

describe("from a desktop width", () => {
  it("shows a top bar with the app name and the pages, and no bottom tabs", async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    await renderAt("/friends");

    const main = page.getByRole("navigation", { name: "Main" });

    await expect.element(main).toBeVisible();
    await expect
      .element(page.getByRole("img", { name: "Zenvie" }))
      .toBeVisible();
    await expect
      .element(
        page.getByRole("navigation", { includeHidden: true, name: "Tabs" })
      )
      .not.toBeVisible();

    const links = main
      .getByRole("link")
      .elements()
      .map((link) => [
        link.textContent,
        link.getAttribute("href"),
        link.getAttribute("aria-current"),
      ]);

    expect(links).toStrictEqual([
      ["My Wishlists", "/", null],
      ["Friends", "/friends", "page"],
      ["Reserved", "/reserved", null],
    ]);
  });
});

describe("from a desktop width, the avatar menu", () => {
  it("opens Account from the avatar menu", async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    await renderAt("/");

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Account" }).click();

    await expect
      .element(page.getByRole("heading", { name: "Account page" }))
      .toBeVisible();
  });

  it("offers Sign out in the avatar menu", async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    await renderAt("/");

    await page.getByRole("button", { name: "Account menu" }).click();

    await expect
      .element(page.getByRole("menuitem", { name: "Sign out" }))
      .toBeVisible();
  });

  it("offers Admin in the avatar menu to a User who holds its Permission", async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    await renderAt("/", { user: grace });

    await page.getByRole("button", { name: "Account menu" }).click();

    await expect
      .element(page.getByRole("menuitem", { name: "Admin" }))
      .toHaveAttribute("href", "/admin");
  });

  it("offers no Admin in the avatar menu to a User without it", async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    await renderAt("/");

    await page.getByRole("button", { name: "Account menu" }).click();

    await expect
      .element(page.getByRole("menuitem", { name: "Sign out" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("menuitem", { name: "Admin" }))
      .not.toBeInTheDocument();
  });
});

describe("in the Christmas theme", () => {
  it("lets it snow from the logo of the top bar", async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    await renderAt("/", { christmas: true });

    await expect
      .element(page.getByRole("button", { name: "Let it snow" }))
      .toBeVisible();
  });

  it("keeps the logo a picture without it", async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    await renderAt("/");

    await expect
      .element(page.getByRole("img", { name: "Zenvie" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Let it snow" }))
      .not.toBeInTheDocument();
  });
});
