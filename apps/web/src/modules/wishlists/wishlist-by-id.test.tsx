import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { Effect } from "effect";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { MyWishlistPage } from "#/modules/wishlists/my-wishlist-page.tsx";
import { WishlistById } from "#/modules/wishlists/wishlist-by-id.tsx";

vi.setConfig({ testTimeout: 15_000 });

const SLOW_MS = 2000;

/** Shorter than `SLOW_MS`: what shows before the server answers came from the cache. */
const FROM_CACHE = { timeout: 1000 };

const BIRTHDAY_ID = "0196f0c4-0000-7000-8000-00000000000a";

interface ListedWishlistJson {
  readonly audience: { readonly kind: "all-friends" };
  readonly createdAt: string;
  readonly currency: string;
  readonly eventDate: string | null;
  readonly id: string;
  readonly isPast: boolean;
  readonly name: string;
}

const birthday: ListedWishlistJson = {
  audience: { kind: "all-friends" },
  createdAt: "2026-11-30T10:00:00.000Z",
  currency: "EUR",
  eventDate: null,
  id: BIRTHDAY_ID,
  isPast: false,
  name: "Birthday",
};

const christmas: ListedWishlistJson = {
  ...birthday,
  currency: "USD",
  eventDate: "2026-12-25",
  id: "0196f0c4-0000-7000-8000-00000000000b",
  name: "Christmas",
};

const bike = {
  contentUpdatedAt: "2026-11-30T10:00:00.000Z",
  createdAt: "2026-11-30T10:00:00.000Z",
  id: "0196f0c4-0000-7000-8000-000000000b01",
  imageUrl: null,
  note: null,
  price: null,
  title: "A bike",
  url: null,
};

/**
 * Answers the API as a server holding `wishlists`, each with the one Wish
 * `bike`, would: the first of them is mine. A DELETE removes the Wishlist;
 * after it, the lists answer slowly, as a cached one would show meanwhile.
 */
const serve = (wishlists: readonly ListedWishlistJson[]) => {
  let live = wishlists;

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      await Promise.resolve();
      const request = new Request(input, init);
      const { pathname } = new URL(request.url);

      if (request.method === "DELETE") {
        live = live.filter((wishlist) => !pathname.endsWith(wishlist.id));

        return new Response(null, { status: 204 });
      }

      const isList = pathname === "/api/wishlists";

      if (isList || pathname === "/api/wishlists/mine") {
        if (live.length < wishlists.length) {
          await Effect.runPromise(Effect.sleep(SLOW_MS));
        }

        return Response.json(isList ? live : (live[0] ?? null));
      }

      if (pathname.endsWith("/history")) {
        return Response.json([]);
      }

      return Response.json([bike]);
    })
  );
};

// The page at `/wishlists/<id>`, and `/`, where deleting the Wishlist leads.
// Queries stay fresh 30 seconds, as in the app (`router.tsx`).
const renderAt = async (id: string, start = `/wishlists/${id}`) => {
  const root = createRootRoute();

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [start] }),
    routeTree: root.addChildren([
      createRoute({
        component: MyWishlistPage,
        getParentRoute: () => root,
        path: "/",
      }),
      createRoute({
        component: () => <WishlistById id={id} />,
        getParentRoute: () => root,
        path: "/wishlists/$id",
      }),
    ]),
  });

  await render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } })
      }
    >
      <RouterProvider router={router} />
    </QueryClientProvider>
  );

  return router;
};

const deleteWishlist = async () => {
  await page.getByRole("button", { name: "Wishlist menu" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
};

describe("one Wishlist of mine, by its id", () => {
  it("shows that Wishlist, its currency and its Wishes, not another of mine", async () => {
    serve([christmas, birthday]);

    await renderAt(BIRTHDAY_ID);

    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Birthday");
    await expect.element(page.getByText("Prices in EUR")).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "A bike" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Wishlist menu" }))
      .toBeVisible();
  });

  it("returns to /, showing the Wishlist that is now first, once the Wishlist is deleted", async () => {
    serve([birthday, christmas]);

    // `/` read first: its cached Wishlist is the one deleted.
    const router = await renderAt(BIRTHDAY_ID, "/");

    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Birthday");
    await router.navigate({
      params: { id: BIRTHDAY_ID },
      to: "/wishlists/$id",
    });
    await expect.element(page.getByText("Prices in EUR")).toBeVisible();

    await deleteWishlist();

    // Once at `/`, the deleted Wishlist never shows, not even from the cache.
    await expect
      .poll(() => router.state.location.pathname, { timeout: SLOW_MS * 2 })
      .toBe("/");
    expect(document.querySelector("h1")?.textContent).not.toBe("Birthday");
    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Christmas");
  });
});

describe("one Wishlist of mine, when the id is not one", () => {
  it("says it is not found, with a way back to /, for an id none of mine has", async () => {
    serve([christmas]);

    await renderAt(BIRTHDAY_ID);

    await expect.element(page.getByText("Wishlist not found")).toBeVisible();
    await expect
      .element(page.getByRole("link", { name: "Back to my Wishlists" }))
      .toHaveAttribute("href", "/");
  });

  it("says it is not found for a malformed id", async () => {
    serve([christmas, birthday]);

    await renderAt("not-an-id");

    await expect.element(page.getByText("Wishlist not found")).toBeVisible();
  });

  it("shows the deleted Wishlist not found on Back, not from the cache", async () => {
    serve([christmas, birthday]);

    const router = await renderAt(BIRTHDAY_ID, "/");

    await router.navigate({
      params: { id: BIRTHDAY_ID },
      to: "/wishlists/$id",
    });
    await expect.element(page.getByText("Prices in EUR")).toBeVisible();
    await deleteWishlist();
    await expect
      .poll(() => router.state.location.pathname, { timeout: SLOW_MS * 2 })
      .toBe("/");

    router.history.back();

    await expect
      .element(page.getByText("Wishlist not found"), FROM_CACHE)
      .toBeVisible();
  });
});
