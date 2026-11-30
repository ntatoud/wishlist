import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { cookieName } from "@wishlist/i18n/runtime";

import { AccountPage } from "#/modules/account/account-page.tsx";
import { PreferencesProvider } from "#/modules/preferences/preferences-provider.tsx";

const ada = {
  displayName: "Ada Lovelace",
  email: "ada@example.com",
  handle: "ada",
  id: "0196f0c4-0000-7000-8000-000000000001",
  role: null,
};

/** `/account`, in the Language of the cookie. */
const renderAccountPage = async () => {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({
      component: () => (
        <PreferencesProvider>
          <AccountPage user={ada} />
        </PreferencesProvider>
      ),
    }),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

describe("the Account page", () => {
  afterEach(async () => {
    // Other tests run in English, the Language without a cookie.
    await cookieStore.delete(cookieName);
  });

  it("shows the Language switcher, on English", async () => {
    await renderAccountPage();

    await expect
      .element(page.getByRole("heading", { name: "Account" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("radio", { name: "English" }))
      .toBeChecked();
  });

  it("shows the User's Handle with its @", async () => {
    await renderAccountPage();

    await expect.element(page.getByText("@ada")).toBeVisible();
  });

  it("speaks French once French is chosen", async () => {
    await renderAccountPage();

    await page.getByRole("radio", { name: "Français" }).click();

    await expect
      .element(page.getByRole("heading", { name: "Compte" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("radiogroup", { name: "Langue" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("radio", { name: "Français" }))
      .toBeChecked();
  });
});
