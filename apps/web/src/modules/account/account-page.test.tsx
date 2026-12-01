import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
  useRouteContext,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { cookieName } from "@wishlist/i18n/runtime";

import { AccountPage } from "#/modules/account/account-page.tsx";
import { currentUserQueryOptions } from "#/modules/auth/current-user.ts";
import { PreferencesProvider } from "#/modules/preferences/preferences-provider.tsx";

const ada = {
  displayName: "Ada Lovelace",
  email: "ada@example.com",
  handle: "ada",
  id: "0196f0c4-0000-7000-8000-000000000001",
  role: null,
};

const decodeChange = Schema.decodeUnknownSync(
  Schema.Struct({ displayName: Schema.String })
);

/** The Account page of the User the root route read, as `/account` renders it. */
const AccountRoute = () => {
  const { currentUser } = useRouteContext({ strict: false });

  return currentUser ? <AccountPage user={currentUser} /> : null;
};

/**
 * `/account`, in the Language of the cookie, for Ada: the root route reads her
 * from the query cache, as the app's does.
 */
const renderAccountPage = async () => {
  onTestFinished(async () => {
    // Other tests run in English and the System scheme, the Preferences without a cookie.
    await cookieStore.delete(cookieName);
    await cookieStore.delete("color-scheme");
  });

  const queryClient = new QueryClient();
  queryClient.setQueryData(currentUserQueryOptions.queryKey, ada);

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({
      beforeLoad: async () => ({
        currentUser: await queryClient.query({
          ...currentUserQueryOptions,
          staleTime: "static",
        }),
      }),
      component: () => (
        <PreferencesProvider>
          <AccountRoute />
        </PreferencesProvider>
      ),
    }),
  });

  await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

/**
 * Answers the display name endpoint as the server would, and keeps the bodies
 * the page sent to it.
 */
const serveDisplayName = (status = 200) => {
  const sent: unknown[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      const body = decodeChange(await request.json());

      sent.push(body);

      return status === 200
        ? Response.json({ ...ada, displayName: body.displayName.trim() })
        : Response.json({}, { status });
    })
  );

  return sent;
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

describe("the Account page, its display name", () => {
  it("saves a new display name, trimmed, and shows it at once", async () => {
    const sent = serveDisplayName();
    await renderAccountPage();

    await page.getByRole("button", { name: "Edit your display name" }).click();
    const field = page.getByRole("textbox", { name: "Display name" });
    await expect.element(field).toHaveValue("Ada Lovelace");
    await field.fill("  Ada King ");
    await page.getByRole("button", { name: "Save" }).click();

    await expect.element(page.getByText("Ada King")).toBeVisible();
    await expect
      .element(page.getByText("Ada Lovelace"))
      .not.toBeInTheDocument();
    expect(sent).toStrictEqual([{ displayName: "Ada King" }]);
    await expect
      .element(page.getByRole("button", { name: "Edit your display name" }))
      .toHaveFocus();
  });

  it("edits in its row, the name selected, and Cancel puts it back unsent", async () => {
    const sent = serveDisplayName();
    await renderAccountPage();

    await page.getByRole("button", { name: "Edit your display name" }).click();
    const field = page.getByRole("textbox", { name: "Display name" });
    await expect.element(field).toHaveFocus();
    expect(window.getSelection()?.toString()).toBe("Ada Lovelace");
    await field.fill("Ada King");
    await page.getByRole("button", { name: "Cancel" }).click();

    await expect.element(field).not.toBeInTheDocument();
    await expect.element(page.getByText("Ada Lovelace")).toBeVisible();
    expect(sent).toStrictEqual([]);
  });

  it("cancels on Escape", async () => {
    const sent = serveDisplayName();
    await renderAccountPage();

    await page.getByRole("button", { name: "Edit your display name" }).click();
    await page.getByRole("textbox", { name: "Display name" }).fill("Ada King");
    await userEvent.keyboard("{Escape}");

    await expect
      .element(page.getByRole("textbox", { name: "Display name" }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "Edit your display name" }))
      .toHaveFocus();
    expect(sent).toStrictEqual([]);
  });

  it("refuses a blank display name without sending it", async () => {
    const sent = serveDisplayName();
    await renderAccountPage();

    await page.getByRole("button", { name: "Edit your display name" }).click();
    await page.getByRole("textbox", { name: "Display name" }).fill("   ");
    await page.getByRole("button", { name: "Save" }).click();

    await expect
      .element(page.getByText("Enter the name others will see."))
      .toBeVisible();
    expect(sent).toStrictEqual([]);
  });

  it("says so when the server fails to save it", async () => {
    serveDisplayName(500);
    await renderAccountPage();

    await page.getByRole("button", { name: "Edit your display name" }).click();
    await page.getByRole("textbox", { name: "Display name" }).fill("Ada King");
    await page.getByRole("button", { name: "Save" }).click();

    await expect
      .element(page.getByText("Could not change your display name. Try again."))
      .toBeVisible();
  });
});
