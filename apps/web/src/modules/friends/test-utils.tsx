import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { onTestFinished, vi } from "vite-plus/test";
import { render } from "vitest-browser-react";

import type { OpenedFriendWishlist } from "@wishlist/contracts/wishlists/friend-wishlist";
import { Toaster } from "@wishlist/ui/toast";

/** A Friend's Wishlist as the API sends it. */
export type FriendWishlistJson = typeof OpenedFriendWishlist.Encoded;

export type FriendWishJson = FriendWishlistJson["wishlist"]["wishes"][number];

export type SecretWishJson =
  FriendWishlistJson["wishlist"]["secretWishes"][number];

type ReservationJson = NonNullable<FriendWishJson["reservation"]>;

export const WISHLIST_ID = "0196f0c4-0000-7000-8000-00000000000a";

export const ALICE = {
  displayName: "Alice",
  handle: "alice",
  id: "0196f0c4-0000-7000-8000-00000000a11c",
  pictureHash: null,
} as const;

/** The signed-in User, as a Reservation names them. */
export const ME = {
  displayName: "Me",
  id: "0196f0c4-0000-7000-8000-0000000000e0",
} as const;

export const BOB = {
  displayName: "Bob",
  id: "0196f0c4-0000-7000-8000-0000000000b0",
} as const;

/** A Wish of Alice's, titled "A lamp" and not reserved, unless `overrides` say otherwise. */
export const friendWish = (
  overrides: Partial<FriendWishJson> = {}
): FriendWishJson => ({
  contentUpdatedAt: new Date("2026-11-30T10:00:00.000Z"),
  createdAt: new Date("2026-11-30T10:00:00.000Z"),
  id: "0196f0c4-0000-7000-8000-000000000b01",
  imageUrl: null,
  note: null,
  price: null,
  reservation: null,
  title: "A lamp",
  url: null,
  ...overrides,
});

/** Bob's Reservation, unless `overrides` say otherwise. */
export const reservation = (
  overrides: Partial<ReservationJson> = {}
): ReservationJson => ({
  comment: null,
  isMine: false,
  reserver: BOB,
  updatedSinceReserved: false,
  ...overrides,
});

/** The signed-in User's own Reservation. */
export const myReservation = (
  overrides: Partial<ReservationJson> = {}
): ReservationJson => reservation({ isMine: true, reserver: ME, ...overrides });

/** Alice's Wishlist "Birthday", shared with all her Friends, unless `overrides` say otherwise. */
export const friendWishlist = (
  overrides: Partial<FriendWishlistJson["wishlist"]> = {}
): FriendWishlistJson => ({
  owner: ALICE,
  wishlist: {
    currency: "EUR",
    id: WISHLIST_ID,
    name: "Birthday",
    secretWishes: [],
    sharedWithAllFriends: true,
    wishes: [],
    ...overrides,
  },
});

/** What the API sends when it refuses or fails. */
export type ErrorBody =
  | { readonly _tag: string }
  | { readonly message: string };

/** What the API answers: a status, and a JSON body unless there is none. */
export interface Answer {
  readonly body?: unknown;
  readonly status: number;
}

/** A request the page sent: its JSON body is left out when it had none. */
interface SentRequest {
  body?: unknown;
  readonly method: string;
  readonly path: string;
}

const respond = ({ body, status }: Answer) =>
  body === undefined
    ? new Response(null, { status })
    : Response.json(body, { status });

/**
 * Stubs `fetch` for the test: `route` answers each request. Returns the
 * requests other than reads (GET), in the order they came.
 */
export const stubApi = (route: (request: SentRequest) => Answer) => {
  const sent: SentRequest[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      await Promise.resolve();

      const incoming = new Request(input, init);
      const text = await incoming.text();

      const request: SentRequest = {
        method: incoming.method,
        path: new URL(incoming.url).pathname,
      };

      if (text !== "") {
        request.body = JSON.parse(text);
      }

      if (request.method !== "GET") {
        sent.push(request);
      }

      return respond(route(request));
    })
  );

  return sent;
};

/**
 * Mounts `routes` (a component per path) under a memory router at `at`, with the
 * Toaster when `toasts`, and returns the router. No delay before a retry.
 */
export const renderRoutes = async (
  routes: Readonly<Record<string, () => ReactNode>>,
  {
    at = "/",
    toasts = false,
    client = new QueryClient({
      defaultOptions: { queries: { retryDelay: 0 } },
    }),
  }: {
    readonly at?: string;
    readonly client?: QueryClient;
    readonly toasts?: boolean;
  } = {}
) => {
  const root = createRootRoute({ component: Outlet });

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [at] }),
    routeTree: root.addChildren(
      Object.entries(routes).map(([path, component]) =>
        createRoute({ component, getParentRoute: () => root, path })
      )
    ),
  });

  await render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
      {toasts ? <Toaster /> : null}
    </QueryClientProvider>
  );

  return router;
};
