import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, onTestFinished } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { getLocale, overwriteGetLocale } from "@wishlist/i18n/runtime";

import { LegalPage } from "#/modules/legal/legal-page.tsx";
import { PreferencesProvider } from "#/modules/preferences/preferences-provider.tsx";

const englishLocale = getLocale;

const inFrench = () => {
  overwriteGetLocale(() => "fr");
  onTestFinished(() => {
    overwriteGetLocale(englishLocale);
  });
};

/** The page alone, under a router for the logo's link and the Preferences for the Language switcher. */
const renderPage = async () => {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/legal"] }),
    routeTree: createRootRoute({ component: LegalPage }),
  });

  return await render(
    <PreferencesProvider>
      <RouterProvider router={router} />
    </PreferencesProvider>
  );
};

describe("the Legal notice", () => {
  it("names the host, the database and where they run, in English", async () => {
    await renderPage();

    await expect
      .element(page.getByRole("heading", { level: 1, name: "Legal notice" }))
      .toBeVisible();
    await expect.element(page.getByText(/Netlify, Inc\./u)).toBeVisible();
    await expect.element(page.getByText(/Databricks, Inc\./u)).toBeVisible();
    await expect.element(page.getByText(/Frankfurt/u)).toBeVisible();
    await expect
      .element(page.getByText(/^Last updated: \w{3} \d{1,2}, \d{4}$/u))
      .toBeVisible();
  });

  it("is written in French for a French reader", async () => {
    inFrench();
    await renderPage();

    await expect
      .element(
        page.getByRole("heading", { level: 1, name: "Mentions légales" })
      )
      .toBeVisible();
    await expect.element(page.getByText(/Francfort/u)).toBeVisible();
    await expect
      .element(page.getByText(/^Dernière mise à jour : \d{1,2} \S+ \d{4}$/u))
      .toBeVisible();
  });

  it("states the publisher stays anonymous under the law that allows it", async () => {
    await renderPage();

    await expect
      .element(page.getByRole("link", { name: /law No\. 2004-575/u }))
      .toHaveAttribute("href", expect.stringContaining("legifrance.gouv.fr"));
  });
});
