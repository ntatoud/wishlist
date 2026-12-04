import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import type { NewFriendNotification } from "@zenvie/contracts/notifications/notification";
import { Toaster } from "@zenvie/ui/toast";

import { NotificationsPage } from "#/modules/notifications/notifications-page.tsx";

vi.setConfig({ testTimeout: 15_000 });

type NotificationJson = typeof NewFriendNotification.Encoded;

/** 12 hex digits made of `handle`, for the uuids the API sends. */
const hexOf = (handle: string) =>
  [...new TextEncoder().encode(handle)]
    .map((byte) => byte.toString(16))
    .join("")
    .padStart(12, "0")
    .slice(-12);

const HOUR = 3_600_000;

/**
 * A Notification that the User is now Friends with `handle`, unread and a
 * minute old unless told.
 */
const newFriend = (
  handle: string,
  {
    read = false,
    hoursAgo = 1 / 60,
  }: { readonly read?: boolean; readonly hoursAgo?: number } = {}
): NotificationJson => ({
  friend: {
    displayName: handle,
    handle,
    id: `0196f0c4-0000-7000-8000-${hexOf(handle)}`,
    pictureHash: null,
  },
  id: `0196f0c4-0000-7000-9000-${hexOf(handle)}`,
  kind: "new-friend",
  read,
  updatedAt: new Date(Date.now() - hoursAgo * HOUR),
});

interface Sent {
  readonly method: string;
  readonly path: string;
}

/**
 * Serves the list from `notifications` and answers every other request with
 * `status`, 204 unless told. Returns the requests other than reads.
 */
const serve = (notifications: readonly NotificationJson[], status = 204) => {
  const sent: Sent[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      await Promise.resolve();

      const request = new Request(input, init);
      const path = new URL(request.url).pathname;

      if (request.method === "GET") {
        return Response.json(notifications);
      }

      sent.push({ method: request.method, path });

      return new Response(null, { status });
    })
  );

  return sent;
};

const renderPage = async () => {
  const rootRoute = createRootRoute({ component: Outlet });

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/notifications"] }),
    routeTree: rootRoute.addChildren([
      createRoute({
        component: NotificationsPage,
        getParentRoute: () => rootRoute,
        path: "/notifications",
      }),
      createRoute({
        component: () => <h1>Friend page</h1>,
        getParentRoute: () => rootRoute,
        path: "/friends/$handle",
      }),
    ]),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );

  return router;
};

/** A finger dragging `row` `distance` pixels to the left, then lifting. */
const swipeLeft = (row: Element, distance: number) => {
  const touch = { bubbles: true, pointerId: 7, pointerType: "touch" };
  const start = 300;

  row.dispatchEvent(
    new PointerEvent("pointerdown", { ...touch, clientX: start, clientY: 20 })
  );
  row.dispatchEvent(
    new PointerEvent("pointermove", {
      ...touch,
      clientX: start - distance,
      clientY: 22,
    })
  );
  row.dispatchEvent(
    new PointerEvent("pointerup", {
      ...touch,
      clientX: start - distance,
      clientY: 22,
    })
  );
};

const group = (name: string) => page.getByRole("region", { name });

const item = (text: string) =>
  page.getByRole("listitem").filter({ hasText: text });

describe("the Notifications page", () => {
  it("says there is none yet", async () => {
    serve([]);

    await renderPage();

    await expect.element(page.getByText("No Notifications")).toBeVisible();
  });

  it("words a new Friend in the reader's Language, an unread one marked", async () => {
    serve([newFriend("alice"), newFriend("bob", { read: true })]);

    await renderPage();

    await expect
      .element(item("You're now Friends with @alice").getByText("Unread"))
      .toBeInTheDocument();
    await expect
      .element(item("You're now Friends with @bob").getByText("Unread"))
      .not.toBeInTheDocument();
  });

  it("groups them by age under headings, each saying how long ago", async () => {
    serve([
      newFriend("alice", { hoursAgo: 0 }),
      newFriend("bob", { hoursAgo: 72 }),
      newFriend("chloe", { hoursAgo: 24 * 20 }),
    ]);

    await renderPage();

    await expect
      .element(group("Today").getByText("You're now Friends with @alice"))
      .toBeInTheDocument();
    await expect
      .element(group("Today").getByText("now", { exact: true }))
      .toBeInTheDocument();
    await expect
      .element(group("Last 7 days").getByText("3 days ago"))
      .toBeInTheDocument();
    await expect
      .element(group("Earlier").getByText("2 wk. ago"))
      .toBeInTheDocument();
  });

  it("marks an unread one read and opens the Friend's page", async () => {
    const sent = serve([newFriend("alice")]);
    const router = await renderPage();

    await item("@alice").getByRole("link").click();

    await expect
      .element(page.getByRole("heading", { name: "Friend page" }))
      .toBeVisible();
    expect(router.state.location.pathname).toBe("/friends/alice");
    await vi.waitFor(() => {
      expect(sent).toStrictEqual([
        {
          method: "POST",
          path: `/api/notifications/${newFriend("alice").id}/read`,
        },
      ]);
    });
  });

  it("marks nothing when opening a read one", async () => {
    const sent = serve([newFriend("bob", { read: true })]);
    await renderPage();

    await item("@bob").getByRole("link").click();

    await expect
      .element(page.getByRole("heading", { name: "Friend page" }))
      .toBeVisible();
    expect(sent).toStrictEqual([]);
  });

  it("deletes one with its ×", async () => {
    const sent = serve([newFriend("alice")]);
    await renderPage();

    await item("@alice")
      .getByRole("button", { name: "Delete this Notification" })
      .click();

    await vi.waitFor(() => {
      expect(sent).toStrictEqual([
        {
          method: "DELETE",
          path: `/api/notifications/${newFriend("alice").id}`,
        },
      ]);
    });
  });

  it("deletes one swiped to the left with a finger", async () => {
    const sent = serve([newFriend("alice")]);
    await renderPage();
    await expect.element(item("@alice")).toBeVisible();

    swipeLeft(item("@alice").element(), 150);

    await vi.waitFor(() => {
      expect(sent).toStrictEqual([
        {
          method: "DELETE",
          path: `/api/notifications/${newFriend("alice").id}`,
        },
      ]);
    });
  });

  it("slides one back when its delete fails after a swipe", async () => {
    serve([newFriend("alice")], 500);
    await renderPage();
    const row = item("@alice");
    await expect.element(row).toBeVisible();

    swipeLeft(row.element(), 150);

    await expect
      .element(page.getByText("Could not update your Notifications."))
      .toBeVisible();
    await expect
      .poll(() => row.element().getAttribute("style"))
      .toContain("--swipe-x: 0px");
  });

  it("keeps one swiped too short, and opens nothing", async () => {
    const sent = serve([newFriend("alice")]);
    const router = await renderPage();
    await expect.element(item("@alice")).toBeVisible();

    swipeLeft(item("@alice").element(), 40);

    expect(sent).toStrictEqual([]);
    expect(router.state.location.pathname).toBe("/notifications");
  });

  it("marks all read, and deletes all read", async () => {
    const sent = serve([newFriend("alice"), newFriend("bob", { read: true })]);
    await renderPage();

    await page.getByRole("button", { name: "Mark all read" }).click();
    await page.getByRole("button", { name: "Delete all read" }).click();

    await vi.waitFor(() => {
      expect(sent).toStrictEqual([
        { method: "POST", path: "/api/notifications/read-all" },
        { method: "DELETE", path: "/api/notifications/read" },
      ]);
    });
  });

  it("greys out Mark all read with none unread, and Delete all read with none read", async () => {
    serve([newFriend("alice")]);
    await renderPage();

    await expect.element(item("@alice")).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Mark all read" }))
      .toBeEnabled();
    await expect
      .element(page.getByRole("button", { name: "Delete all read" }))
      .toBeDisabled();
  });
});
