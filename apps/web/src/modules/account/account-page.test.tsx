import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, onTestFinished } from "vite-plus/test";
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
  onTestFinished(async () => {
    // Other tests run in English and the System scheme, the Preferences without a cookie.
    await cookieStore.delete(cookieName);
    await cookieStore.delete("color-scheme");
  });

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

describe("the Account page, its Language", () => {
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

describe("the Account page, its Color mode", () => {
  it("follows the device's Color mode until another is chosen", async () => {
    await renderAccountPage();

    await expect
      .element(page.getByRole("radio", { name: "System" }))
      .toBeChecked();
    expect(document.documentElement.dataset.colorScheme).toBe("system");
  });

  it("draws the page dark once Dark is chosen, and keeps it", async () => {
    await renderAccountPage();

    await page.getByRole("radio", { name: "Dark" }).click();

    await expect
      .element(page.getByRole("radio", { name: "Dark" }))
      .toBeChecked();
    expect(document.documentElement.dataset.colorScheme).toBe("dark");
    expect(getComputedStyle(document.documentElement).colorScheme).toBe("dark");
    await expect(cookieStore.get("color-scheme")).resolves.toMatchObject({
      value: "dark",
    });
  });
});
