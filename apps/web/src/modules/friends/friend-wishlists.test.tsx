import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { FriendWishlistList } from "@wishlist/contracts/wishlists/friend-wishlist";

import { FriendWishlists } from "#/modules/friends/friend-wishlists.tsx";

vi.setConfig({ testTimeout: 15_000 });

const FriendWishlistListJson = Schema.toCodecJson(FriendWishlistList);

const HANDLE = "alice";

const owner = {
  displayName: "Alice",
  handle: HANDLE,
  id: "0196f0c4-0000-7000-8000-00000000a11c",
};

const christmas = {
  currency: "EUR",
  eventDate: "2026-12-25",
  id: "0196f0c4-0000-7000-8000-00000000000a",
  isPast: false,
  name: "Christmas",
  sharedWithAllFriends: true,
};

const books = {
  currency: "EUR",
  eventDate: null,
  id: "0196f0c4-0000-7000-8000-00000000000b",
  isPast: false,
  name: "Books",
  sharedWithAllFriends: true,
};

const housewarming = {
  currency: "EUR",
  eventDate: "2026-03-14",
  id: "0196f0c4-0000-7000-8000-00000000000c",
  isPast: true,
  name: "Housewarming",
  sharedWithAllFriends: true,
};

/** What the API answers: a Friend's Wishlists as JSON, or an error. */
type Answer =
  | typeof FriendWishlistListJson.Encoded
  | { readonly _tag: string }
  | { readonly message: string };

/** Answers every request with `body` and `status`. */
const serve = (body: Answer, status = 200) => {
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async () => {
      await Promise.resolve();

      return Response.json(body, { status });
    })
  );
};

// A router around it, for its links. No delay before a retry.
const renderWishlists = async () => {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({
      component: () => <FriendWishlists handle={HANDLE} />,
    }),
  });

  await render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })
      }
    >
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

describe("a Friend's Wishlists", () => {
  it("titles the page with the Friend's name, their Handle under it", async () => {
    serve({ owner, wishlists: [books] });

    await renderWishlists();

    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Alice");
    await expect.element(page.getByText("@alice")).toBeVisible();
  });

  it("links back to the Friends", async () => {
    serve({ owner, wishlists: [books] });

    await renderWishlists();

    await expect
      .element(page.getByRole("link", { name: "Back to Friends" }))
      .toHaveAttribute("href", "/friends");
  });

  it("lists them in the server's order, each with its date and past mark, each opening it", async () => {
    serve({ owner, wishlists: [christmas, books, housewarming] });

    await renderWishlists();

    const list = page.getByRole("list", { name: "Alice's Wishlists" });

    await expect.element(list).toBeVisible();
    expect(
      list
        .getByRole("listitem")
        .elements()
        .map((item) => item.textContent)
    ).toStrictEqual([
      "ChristmasDec 25, 2026",
      "Books",
      "HousewarmingMar 14, 2026Past",
    ]);
    await expect
      .element(list.getByRole("link", { name: /Christmas/u }))
      .toHaveAttribute("href", `/friends/alice/${christmas.id}`);
    await expect
      .element(list.getByRole("link", { name: /Housewarming/u }))
      .toHaveAttribute("href", `/friends/alice/${housewarming.id}`);
  });

  it("notes on a Wishlist's card when it is not shared with all of the Friend's Friends", async () => {
    serve({
      owner,
      wishlists: [christmas, { ...books, sharedWithAllFriends: false }],
    });

    await renderWishlists();

    const list = page.getByRole("list", { name: "Alice's Wishlists" });

    await expect
      .element(list.getByRole("link", { name: /Books/u }))
      .toHaveTextContent("BooksNot shared with all of Alice's Friends");
    await expect
      .element(list.getByRole("link", { name: /Christmas/u }))
      .not.toHaveTextContent(/Not shared with all/u);
  });

  it("keeps Remove Friend in reach", async () => {
    serve({ owner, wishlists: [books] });

    await renderWishlists();

    await page.getByRole("button", { name: "Actions for Alice" }).click();

    await expect
      .element(page.getByRole("menuitem", { name: "Remove Friend" }))
      .toBeVisible();
  });
});

describe("a Friend's Wishlists, when there is nothing to show", () => {
  it("says the Friend has no Wishlist to show, with no error", async () => {
    serve({ owner, wishlists: [] });

    await renderWishlists();

    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Alice");
    await expect.element(page.getByText("No Wishlist to show")).toBeVisible();
    await expect
      .element(page.getByText("Alice has no Wishlist to show you."))
      .toBeVisible();
    await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  });

  it("tells a User who is not a Friend that no Friend is here", async () => {
    serve({ _tag: "FriendNotFound" }, 404);

    await renderWishlists();

    await expect.element(page.getByText("No Friend here")).toBeVisible();
    await expect
      .element(page.getByRole("link", { name: "Back to Friends" }))
      .toHaveAttribute("href", "/friends");
    // A 404 is not tried again.
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("offers to try again when the load fails", async () => {
    serve({ message: "boom" }, 500);

    await renderWishlists();

    await expect
      .element(page.getByText("Could not load these Wishlists."))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Try again" }))
      .toBeVisible();
  });
});
