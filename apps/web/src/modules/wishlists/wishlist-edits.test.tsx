import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import {
  ChangeCurrency,
  isPastOn,
  Rename,
  SetEventDate,
} from "@wishlist/contracts/wishlists/wishlist";

import { WishlistById } from "#/modules/wishlists/wishlist-by-id.tsx";

vi.setConfig({ testTimeout: 15_000 });

// The server's today; the tests use dates far from it on both sides.
const TODAY = "2026-12-02";

const ID = "0196f0c4-0000-7000-8000-00000000000a";

// Each edit of one field is a PUT of that field alone to its own path.
const decodeEdit = Schema.decodeUnknownSync(
  Schema.Union([Rename, ChangeCurrency, SetEventDate])
);

/**
 * Answers the API as a server holding one Wishlist, of `eventDate`, would: a
 * PUT of its name, its currency or its event date changes it, and the list
 * reads it back. Keeps the body of each PUT. With `failing`, fails every PUT.
 */
const serve = (
  eventDate: string | null,
  { failing = false }: { readonly failing?: boolean } = {}
) => {
  let current = {
    audience: { kind: "all-friends" },
    createdAt: "2026-11-30T10:00:00.000Z",
    currency: "EUR",
    eventDate,
    id: ID,
    name: "Birthday",
  };

  const sent: unknown[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      const { pathname } = new URL(request.url);

      if (request.method === "PUT" && failing) {
        return Response.json({}, { status: 500 });
      }

      if (request.method === "PUT") {
        const body = decodeEdit(await request.json());
        sent.push(body);
        current = { ...current, ...body };

        return Response.json(current);
      }

      if (pathname === "/api/wishlists") {
        return Response.json([
          { ...current, isPast: isPastOn(current.eventDate, TODAY) },
        ]);
      }

      return Response.json([]);
    })
  );

  return sent;
};

const renderWishlist = async () => {
  const root = createRootRoute();

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [`/wishlists/${ID}`] }),
    routeTree: root.addChildren([
      createRoute({
        component: () => <WishlistById id={ID} />,
        getParentRoute: () => root,
        path: "/wishlists/$id",
      }),
    ]),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

const shown = (text: string) => page.getByText(text, { exact: true });

const openFromMenu = async (item: string) => {
  await page.getByRole("button", { name: "Wishlist menu" }).click();
  await page.getByRole("menuitem", { name: item }).click();
};

const openEventDate = async () => {
  await openFromMenu("Event date");
};

const heading = () => page.getByRole("heading", { level: 1 });

const dialog = () => page.getByRole("dialog");

const dateField = () => dialog().getByLabelText("Event date", { exact: true });

const nameField = () => dialog().getByLabelText("Name", { exact: true });

// A failed submit is shown, and announced in a status too.
const failure = (text: string) => dialog().getByText(text).first();

describe("the event date of a Wishlist of mine", () => {
  it("sets a date from the menu, and shows it in the header", async () => {
    const sent = serve(null);

    await renderWishlist();
    await expect.element(heading()).toHaveTextContent("Birthday");
    await openEventDate();
    await dateField().fill("2999-12-25");
    await page.getByRole("button", { name: "Save" }).click();

    await expect.element(shown("Dec 25, 2999")).toBeVisible();
    expect(sent).toStrictEqual([{ eventDate: "2999-12-25" }]);
    await expect.element(shown("Past")).not.toBeInTheDocument();
  });

  it("changes the date, starting from the one set", async () => {
    const sent = serve("2999-12-25");

    await renderWishlist();
    await expect.element(shown("Dec 25, 2999")).toBeVisible();
    await openEventDate();
    await expect.element(dateField()).toHaveValue("2999-12-25");
    await dateField().fill("3000-01-01");
    await page.getByRole("button", { name: "Save" }).click();

    await expect.element(shown("Jan 1, 3000")).toBeVisible();
    expect(sent).toStrictEqual([{ eventDate: "3000-01-01" }]);
  });

  it("clears the date, and the header shows none", async () => {
    const sent = serve("2999-12-25");

    await renderWishlist();
    await expect.element(shown("Dec 25, 2999")).toBeVisible();
    await openEventDate();
    await page.getByRole("button", { name: "Remove the date" }).click();

    await expect.element(shown("Dec 25, 2999")).not.toBeInTheDocument();
    expect(sent).toStrictEqual([{ eventDate: null }]);
  });

  it("offers no way to clear a date that is not set", async () => {
    serve(null);

    await renderWishlist();
    await openEventDate();

    await expect.element(dateField()).toHaveValue("");
    await expect
      .element(page.getByRole("button", { name: "Remove the date" }))
      .not.toBeInTheDocument();
  });

  it("marks the date past once it has passed", async () => {
    serve("2001-01-01");

    await renderWishlist();

    await expect.element(shown("Jan 1, 2001")).toBeVisible();
    await expect.element(shown("Past")).toBeVisible();
  });
});

describe("the name of a Wishlist of mine", () => {
  it("renames it from the menu, and shows the new name in the header", async () => {
    const sent = serve(null);

    await renderWishlist();
    await expect.element(heading()).toHaveTextContent("Birthday");
    await openFromMenu("Rename");
    await expect.element(nameField()).toHaveValue("Birthday");
    await nameField().fill("Christmas");
    await dialog().getByRole("button", { name: "Rename" }).click();

    await expect.element(heading()).toHaveTextContent("Christmas");
    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([{ name: "Christmas" }]);
  });

  it("drops an edit left unsaved: the next open starts from the name", async () => {
    serve(null);

    await renderWishlist();
    await openFromMenu("Rename");
    await nameField().fill("Christmas");
    await userEvent.keyboard("{Escape}");
    await expect.element(dialog()).not.toBeInTheDocument();
    await openFromMenu("Rename");

    await expect.element(nameField()).toHaveValue("Birthday");
  });

  it("opens again on the name it was renamed to", async () => {
    serve(null);

    await renderWishlist();
    await openFromMenu("Rename");
    await nameField().fill("Christmas");
    await dialog().getByRole("button", { name: "Rename" }).click();
    await expect.element(heading()).toHaveTextContent("Christmas");
    await expect.element(dialog()).not.toBeInTheDocument();
    await openFromMenu("Rename");

    await expect.element(nameField()).toHaveValue("Christmas");
  });

  it("says so, and keeps the name, when the server fails to rename it", async () => {
    serve(null, { failing: true });

    await renderWishlist();
    await openFromMenu("Rename");
    await nameField().fill("Christmas");
    await dialog().getByRole("button", { name: "Rename" }).click();

    await expect
      .element(failure("Could not rename your Wishlist. Try again."))
      .toBeVisible();
    await expect.element(heading()).toHaveTextContent("Birthday");
  });
});

describe("the currency of a Wishlist of mine", () => {
  it("warns that prices keep their amounts, then changes it", async () => {
    const sent = serve(null);

    await renderWishlist();
    await expect.element(heading()).toHaveTextContent("Birthday");
    await openFromMenu("Change currency");
    await expect
      .element(
        dialog().getByText(
          "Prices keep their amounts: 20 EUR becomes 20 USD, not converted."
        )
      )
      .toBeVisible();
    await dialog().getByLabelText("Currency", { exact: true }).fill("USD");
    await page.getByRole("option", { name: /^USD/u }).click();
    await dialog().getByRole("button", { name: "Change" }).click();

    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([{ currency: "USD" }]);
  });

  it("says so when the server fails to change it", async () => {
    serve(null, { failing: true });

    await renderWishlist();
    await openFromMenu("Change currency");
    await dialog().getByRole("button", { name: "Change" }).click();

    await expect
      .element(failure("Could not change the currency. Try again."))
      .toBeVisible();
  });
});
