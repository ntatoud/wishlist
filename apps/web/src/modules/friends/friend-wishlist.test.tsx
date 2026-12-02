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

import { FriendWishlist as FriendWishlistSchema } from "@wishlist/contracts/wishlists/friend-wishlist";

import { FriendWishlist } from "#/modules/friends/friend-wishlist.tsx";

vi.setConfig({ testTimeout: 15_000 });

const FriendWishlistJson = Schema.toCodecJson(FriendWishlistSchema);

const FRIEND_ID = "0196f0c4-0000-7000-8000-00000000a11c";

const HANDLE = "alice";

const WISHLIST_ID = "0196f0c4-0000-7000-8000-00000000000a";

const owner = { displayName: "Alice", handle: HANDLE, id: FRIEND_ID };

const headphones = {
  contentUpdatedAt: "2026-11-30T10:00:00.000Z",
  createdAt: "2026-11-30T10:00:00.000Z",
  id: "0196f0c4-0000-7000-8000-000000000b01",
  imageUrl: null,
  note: "Black, over-ear",
  price: 24_999,
  reservation: null,
  title: "Headphones",
  url: "https://www.example.com/headphones",
};

const teapot = {
  ...headphones,
  id: "0196f0c4-0000-7000-8000-000000000b02",
  note: null,
  price: null,
  reservation: {
    comment: "Split with Carol",
    isMine: false,
    reserver: {
      displayName: "Bob",
      id: "0196f0c4-0000-7000-8000-0000000000b0",
    },
    updatedSinceReserved: false,
  },
  title: "Teapot",
  url: null,
};

const novel = {
  ...teapot,
  id: "0196f0c4-0000-7000-8000-000000000b03",
  reservation: {
    comment: null,
    isMine: true,
    reserver: { displayName: "Me", id: "0196f0c4-0000-7000-8000-0000000000e0" },
    updatedSinceReserved: false,
  },
  title: "A novel",
};

/** Answers every request with `body` and `status`. */
/** What the API answers: a Friend's Wishlist as JSON, or an error. */
type Answer =
  | typeof FriendWishlistJson.Encoded
  | { readonly _tag: string }
  | { readonly message: string };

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

const withWishes = (
  wishes: readonly (typeof headphones | typeof teapot | typeof novel)[]
) => ({
  owner,
  wishlist: {
    currency: "EUR",
    id: WISHLIST_ID,
    name: "Birthday",
    secretWishes: [],
    sharedWithAllFriends: true,
    wishes,
  },
});

// A router around it, for the link back to Friends. No delay before a retry.
const renderWishlist = async (wishlistId = WISHLIST_ID) => {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({
      component: () => (
        <FriendWishlist handle={HANDLE} wishlistId={wishlistId} />
      ),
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

describe("a Friend's Wishlist, its Wishes", () => {
  it("titles the page with the Wishlist's name, whose it is under it", async () => {
    serve(withWishes([headphones]));

    await renderWishlist();

    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Birthday");
    await expect
      .element(page.getByText("Alice's Wishlist (@alice)"))
      .toBeVisible();
  });

  it("links back to the Friend's Wishlists", async () => {
    serve(withWishes([headphones]));

    await renderWishlist();

    await expect
      .element(page.getByRole("link", { name: "Alice's Wishlists" }))
      .toHaveAttribute("href", "/friends/alice");
  });

  it("shows available and reserved Wishes in their own section", async () => {
    serve(withWishes([headphones, teapot, novel]));

    await renderWishlist();

    const available = page.getByRole("region", { name: "Still available" });
    const reserved = page.getByRole("region", { name: "Already reserved" });

    // Each card in full: title, note, price, link; then who reserved it, and
    // what the caller may do with it.
    await expect
      .element(available.getByRole("article", { name: "Headphones" }))
      .toHaveTextContent("HeadphonesBlack, over-ear€249.99example.comReserve");
    await expect
      .element(available.getByRole("link", { name: "example.com" }))
      .toHaveAttribute("href", headphones.url);
    await expect
      .element(reserved.getByRole("article", { name: "Teapot" }))
      .toHaveTextContent("TeapotSplit with CarolReserved by Bob");
    await expect
      .element(reserved.getByRole("article", { name: "A novel" }))
      .toHaveTextContent("A novelYour ReservationReserved by you");
  });

  it("says so when nothing is reserved yet", async () => {
    serve(withWishes([headphones]));

    await renderWishlist();

    await expect
      .element(page.getByRole("region", { name: "Already reserved" }))
      .toHaveTextContent("Already reservedNothing is reserved yet.");
  });
});

describe("a Friend's Wishlist, its Audience", () => {
  it("notes it is not shared with all of the Friend's Friends, naming nobody else", async () => {
    const answer = withWishes([headphones]);
    serve({
      ...answer,
      wishlist: { ...answer.wishlist, sharedWithAllFriends: false },
    });

    await renderWishlist();

    await expect
      .element(page.getByText("Not shared with all of Alice's Friends"))
      .toBeVisible();
  });

  it("says nothing of its Audience when it is shared with all Friends", async () => {
    serve(withWishes([headphones]));

    await renderWishlist();

    await expect.element(page.getByText("Headphones")).toBeVisible();
    await expect
      .element(page.getByText(/Not shared with all/u))
      .not.toBeInTheDocument();
  });
});

describe("a Friend's Wishlist, when there is nothing to show", () => {
  it("says so when the Wishlist has no Wish", async () => {
    serve(withWishes([]));

    await renderWishlist();

    await expect
      .element(page.getByText("Alice has not added a Wish yet."))
      .toBeVisible();
  });

  it("shows the not-found state for a FriendNotFound 404, the server's one answer to every Wishlist out of reach", async () => {
    serve({ _tag: "FriendNotFound" }, 404);

    await renderWishlist();

    await expect.element(page.getByText("No Friend here")).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Try again" }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole("link", { name: "Back to Friends" }))
      .toHaveAttribute("href", "/friends");
    // A 404 is not tried again.
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("tells the same when the Wishlist id in the URL is malformed, without asking the API", async () => {
    serve(withWishes([]));

    await renderWishlist("abc");

    await expect.element(page.getByText("No Friend here")).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("offers to try again when the load fails", async () => {
    serve({ message: "boom" }, 500);

    await renderWishlist();

    await expect
      .element(page.getByText("Could not load this Wishlist."))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Try again" }))
      .toBeVisible();
  });
});
