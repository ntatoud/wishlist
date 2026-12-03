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

import { isPastOn, SetEventDate } from "@wishlist/contracts/wishlists/wishlist";

import { WishlistById } from "#/modules/wishlists/wishlist-by-id.tsx";

vi.setConfig({ testTimeout: 15_000 });

const decodeSetEventDate = Schema.decodeUnknownSync(SetEventDate);

// The server's today; the tests use dates far from it on both sides.
const TODAY = "2026-12-02";

const ID = "0196f0c4-0000-7000-8000-00000000000a";

/**
 * Answers the API as a server holding one Wishlist, of `eventDate`, would: a
 * PUT of its event date changes it, and the list reads it back. Keeps the
 * body of each PUT.
 */
const serve = (eventDate: string | null) => {
  let current = eventDate;
  const sent: (typeof SetEventDate.Type)[] = [];

  const wishlist = () => ({
    audience: { kind: "all-friends" },
    createdAt: "2026-11-30T10:00:00.000Z",
    currency: "EUR",
    eventDate: current,
    id: ID,
    name: "Birthday",
  });

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      const { pathname } = new URL(request.url);

      if (request.method === "PUT" && pathname.endsWith("/event-date")) {
        const body = decodeSetEventDate(await request.json());
        sent.push(body);
        current = body.eventDate;

        return Response.json(wishlist());
      }

      if (pathname === "/api/wishlists") {
        return Response.json([
          { ...wishlist(), isPast: isPastOn(current, TODAY), wishCount: 0 },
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

const openEventDate = async () => {
  await page.getByRole("button", { name: "Wishlist menu" }).click();
  await page.getByRole("menuitem", { name: "Event date" }).click();
};

const dateField = () =>
  page.getByRole("dialog").getByLabelText("Event date", { exact: true });

describe("the event date of a Wishlist of mine", () => {
  it("sets a date from the menu, and shows it in the header", async () => {
    const sent = serve(null);

    await renderWishlist();
    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Birthday");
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
    await expect.element(dateField()).toHaveValue("12/25/2999");
    await dateField().fill("3000-01-01");
    await page.getByRole("button", { name: "Save" }).click();

    await expect.element(shown("Jan 1, 3000")).toBeVisible();
    expect(sent).toStrictEqual([{ eventDate: "3000-01-01" }]);
  });

  it("picks the date in the calendar, and saves it as before", async () => {
    const sent = serve("2999-12-25");

    await renderWishlist();
    await openEventDate();
    await page.getByRole("button", { name: "Choose a date" }).click();
    await page
      .getByRole("gridcell", { name: "Tuesday, December 31, 2999" })
      .click();
    await expect.element(dateField()).toHaveValue("12/31/2999");
    await page.getByRole("button", { name: "Save" }).click();

    await expect.element(shown("Dec 31, 2999")).toBeVisible();
    expect(sent).toStrictEqual([{ eventDate: "2999-12-31" }]);
  });

  it("saves nothing while the text is not a date, and says why", async () => {
    const sent = serve("2999-12-25");

    await renderWishlist();
    await openEventDate();
    await dateField().fill("32/13/2999");
    await userEvent.tab();
    await expect
      .element(dateField())
      .toHaveAccessibleDescription("Enter a valid date.");
    await page.getByRole("button", { name: "Save" }).click();

    await expect.element(dateField()).toHaveFocus();
    expect(sent).toStrictEqual([]);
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

  it("removes the date even while the text is not a date", async () => {
    const sent = serve("2999-12-25");

    await renderWishlist();
    await openEventDate();
    await dateField().fill("32/13/2999");
    await userEvent.tab();
    await expect
      .element(dateField())
      .toHaveAccessibleDescription("Enter a valid date.");
    await page.getByRole("button", { name: "Remove the date" }).click();

    await expect.poll(() => sent).toStrictEqual([{ eventDate: null }]);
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
