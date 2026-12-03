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

import { Toaster } from "@wishlist/ui/toast";

import { FriendsList } from "#/modules/friends/friends-list.tsx";

vi.setConfig({ testTimeout: 15_000 });

const alice = {
  displayName: "Alice",
  friendsSince: "2026-11-30T10:00:00.000Z",
  handle: "alice",
  id: "0196f0c4-0000-7000-8000-00000000a11c",
};

const FAMILY = "0196f0c4-0000-7000-8000-00000000fa01";
const WORK = "0196f0c4-0000-7000-8000-00000000fa02";
const BOOK_CLUB = "0196f0c4-0000-7000-8000-00000000fa03";

const circleOf = (id: string, name: string) => ({
  createdAt: "2026-12-01T10:00:00.000Z",
  friendCount: 0,
  id,
  name,
});

const circles = [
  circleOf(BOOK_CLUB, "Book club"),
  circleOf(FAMILY, "Family"),
  circleOf(WORK, "Work"),
];

interface Sent {
  readonly method: string;
  readonly path: string;
}

const MEMBER_PATH =
  /^\/api\/circles\/(?<id>[^/]+)\/friends(?:\/(?<handle>[^/]+))?$/u;

/**
 * Serves the Friends, the Circles and who is in each, from `members` (the
 * Circle ids holding Alice), which an add or a remove changes, unless
 * `failWith` answers them instead, with its status and body. Returns the
 * requests other than reads.
 */
const serve = ({
  circles: served = circles,
  failWith,
  members: initial,
}: {
  readonly circles?: readonly ReturnType<typeof circleOf>[];
  readonly failWith?: { readonly body?: unknown; readonly status: number };
  readonly members: readonly string[];
}) => {
  const members = new Set(initial);
  const sent: Sent[] = [];

  const read = (path: string) => {
    if (path === "/api/friends") {
      return [alice];
    }

    const id = MEMBER_PATH.exec(path)?.groups?.id;

    if (id === undefined) {
      return served;
    }

    return members.has(id) ? [alice] : [];
  };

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
        return Response.json(read(path));
      }

      sent.push({ method: request.method, path });

      if (failWith !== undefined) {
        return failWith.body === undefined
          ? new Response(null, { status: failWith.status })
          : Response.json(failWith.body, { status: failWith.status });
      }

      const id = MEMBER_PATH.exec(path)?.groups?.id ?? "";

      if (request.method === "PUT") {
        members.add(id);
      } else {
        members.delete(id);
      }

      return new Response(null, { status: 204 });
    })
  );

  return sent;
};

const renderList = async () => {
  const root = createRootRoute({ component: Outlet });

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/friends"] }),
    routeTree: root.addChildren([
      createRoute({
        component: FriendsList,
        getParentRoute: () => root,
        path: "/friends",
      }),
      createRoute({
        component: () => <p>Circles page</p>,
        getParentRoute: () => root,
        path: "/friends/circles",
      }),
    ]),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
};

const dialog = () => page.getByRole("dialog");

const box = (name: string) =>
  dialog()
    .getByRole("group", { name: "Circles" })
    .getByRole("checkbox", { name });

const openCircles = async () => {
  await page.getByRole("button", { name: "Actions for Alice" }).click();
  await page.getByRole("menuitem", { name: "Circles" }).click();
};

const save = async () => {
  await dialog().getByRole("button", { name: "Save" }).click();
};

describe("a Friend's Circles, from their menu", () => {
  it("ticks the Circles the Friend is in, two of them", async () => {
    serve({ members: [FAMILY, WORK] });
    await renderList();

    await openCircles();

    await expect
      .element(dialog().getByRole("heading"))
      .toHaveTextContent("Alice's Circles");
    await expect.element(box("Family")).toBeChecked();
    await expect.element(box("Work")).toBeChecked();
    await expect.element(box("Book club")).not.toBeChecked();
  });

  it("adds the Friend to a Circle ticked", async () => {
    const sent = serve({ members: [FAMILY] });
    await renderList();

    await openCircles();
    await box("Work").click();
    await save();

    await expect
      .element(page.getByText("Alice's Circles are saved."))
      .toBeVisible();
    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([
      { method: "PUT", path: `/api/circles/${WORK}/friends/alice` },
    ]);

    // Read again on the next opening.
    await openCircles();
    await expect.element(box("Work")).toBeChecked();
    await expect.element(box("Family")).toBeChecked();
  });

  it("takes the Friend out of a Circle unticked, and adds to another in the same save", async () => {
    const sent = serve({ members: [FAMILY, WORK] });
    await renderList();

    await openCircles();
    await box("Family").click();
    await box("Book club").click();
    await save();

    await expect
      .element(page.getByText("Alice's Circles are saved."))
      .toBeVisible();
    expect(sent).toStrictEqual([
      { method: "PUT", path: `/api/circles/${BOOK_CLUB}/friends/alice` },
      { method: "DELETE", path: `/api/circles/${FAMILY}/friends/alice` },
    ]);
  });

  it("sends nothing when nothing changed", async () => {
    const sent = serve({ members: [FAMILY] });
    await renderList();

    await openCircles();
    await save();

    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([]);
  });

  it("says so and stays open when a save fails", async () => {
    serve({ failWith: { status: 500 }, members: [] });
    await renderList();

    await openCircles();
    await box("Family").click();
    await save();

    await expect
      .element(
        // Shown under the form, and said by its live region.
        page.getByText("Could not save Alice's Circles. Try again.").first()
      )
      .toBeVisible();
    await expect.element(box("Family")).toBeChecked();
  });

  it("says the save failed when the Friend is gone", async () => {
    serve({
      failWith: { body: { _tag: "FriendNotFound" }, status: 404 },
      members: [FAMILY],
    });
    await renderList();

    await openCircles();
    await box("Family").click();
    await save();

    await expect
      .element(
        page.getByText("Could not save Alice's Circles. Try again.").first()
      )
      .toBeVisible();
    await expect
      .element(page.getByText("Alice's Circles are saved."))
      .not.toBeInTheDocument();
  });

  it("says so when the User has no Circle", async () => {
    serve({ circles: [], members: [] });
    await renderList();

    await openCircles();

    await expect
      .element(dialog().getByText("You have no Circle yet."))
      .toBeVisible();
    await expect
      .element(dialog().getByRole("button", { name: "Save" }))
      .not.toBeInTheDocument();
  });
});
