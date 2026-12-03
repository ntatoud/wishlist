import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { Toaster } from "@wishlist/ui/toast";

import { CirclesList } from "#/modules/circles/circles-list.tsx";

vi.setConfig({ testTimeout: 15_000 });

const FAMILY = "0196f0c4-0000-7000-8000-00000000fa01";

const friendOf = (displayName: string, handle: string, id: string) => ({
  displayName,
  friendsSince: "2026-11-30T10:00:00.000Z",
  handle,
  id,
});

const alice = friendOf(
  "Alice",
  "alice",
  "0196f0c4-0000-7000-8000-00000000a11c"
);

const bob = friendOf("Bob", "bob", "0196f0c4-0000-7000-8000-000000000b0b");

const carol = friendOf(
  "Carol",
  "carol",
  "0196f0c4-0000-7000-8000-0000000ca201"
);

type Friend = ReturnType<typeof friendOf>;

/**
 * Serves `friends`, and one Circle, Family, holding the Friends of `members`,
 * which an add or a remove changes, unless `failWith` answers it instead.
 * Returns the requests other than reads.
 */
const serve = ({
  failWith,
  friends = [alice, bob, carol],
  members: initial,
}: {
  readonly failWith?: number;
  readonly friends?: readonly Friend[];
  readonly members: readonly Friend[];
}) => {
  const members = new Set(initial.map(({ handle }) => handle));
  const sent: string[] = [];

  const read = (path: string) => {
    if (path === "/api/friends") {
      return friends;
    }

    if (path === "/api/circles") {
      return [
        {
          createdAt: "2026-12-01T10:00:00.000Z",
          friendCount: members.size,
          id: FAMILY,
          name: "Family",
        },
      ];
    }

    return friends.filter(({ handle }) => members.has(handle));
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

      sent.push(`${request.method} ${path}`);

      if (failWith !== undefined) {
        return new Response(null, { status: failWith });
      }

      const handle = path.split("/").at(-1) ?? "";

      if (request.method === "PUT") {
        members.add(handle);
      } else {
        members.delete(handle);
      }

      return new Response(null, { status: 204 });
    })
  );

  return sent;
};

const renderList = async () => {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({ component: CirclesList }),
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
    .getByRole("group", { name: "Friends" })
    .getByRole("checkbox", { name });

const family = () => page.getByRole("button", { name: /^Family/u });

const openFamily = async () => {
  await family().click();
};

const save = async () => {
  await dialog().getByRole("button", { name: "Save" }).click();
};

const saved = async () => {
  await expect.element(page.getByText("Family is saved.")).toBeVisible();
  await expect.element(dialog()).not.toBeInTheDocument();
};

describe("a Circle, opened from the Circles page", () => {
  it("lists all the Friends, those in it ticked", async () => {
    serve({ members: [alice, carol] });
    await renderList();

    await openFamily();

    await expect
      .element(dialog().getByRole("heading"))
      .toHaveTextContent("Family");
    await expect.element(box("Alice")).toBeChecked();
    await expect.element(box("Bob")).not.toBeChecked();
    await expect.element(box("Carol")).toBeChecked();
  });

  it("adds a Friend ticked, and counts one Friend more", async () => {
    const sent = serve({ members: [alice] });
    await renderList();

    await openFamily();
    await box("Bob").click();
    await save();

    await saved();
    expect(sent).toStrictEqual([`PUT /api/circles/${FAMILY}/friends/bob`]);
    await expect.element(family()).toHaveTextContent("Family2 Friends");

    // Read again on the next opening.
    await openFamily();
    await expect.element(box("Alice")).toBeChecked();
    await expect.element(box("Bob")).toBeChecked();
  });

  it("takes a Friend unticked out of it, and counts one Friend less", async () => {
    const sent = serve({ members: [alice, bob] });
    await renderList();

    await openFamily();
    await box("Alice").click();
    await save();

    await saved();
    expect(sent).toStrictEqual([`DELETE /api/circles/${FAMILY}/friends/alice`]);
    await expect.element(family()).toHaveTextContent("Family1 Friend");
  });

  it("adds and takes out in the same save", async () => {
    const sent = serve({ members: [alice, bob] });
    await renderList();

    await openFamily();
    await box("Alice").click();
    await box("Carol").click();
    await save();

    await saved();
    expect(sent).toStrictEqual([
      `PUT /api/circles/${FAMILY}/friends/carol`,
      `DELETE /api/circles/${FAMILY}/friends/alice`,
    ]);

    await openFamily();
    await expect.element(box("Alice")).not.toBeChecked();
    await expect.element(box("Bob")).toBeChecked();
    await expect.element(box("Carol")).toBeChecked();
  });

  it("sends nothing when nothing changed", async () => {
    const sent = serve({ members: [alice] });
    await renderList();

    await openFamily();
    await save();

    await saved();
    expect(sent).toStrictEqual([]);
  });

  it("says so and stays open when a save fails", async () => {
    serve({ failWith: 500, members: [] });
    await renderList();

    await openFamily();
    await box("Alice").click();
    await save();

    await expect
      .element(
        // Shown under the form, and said by its live region.
        page.getByText("Could not save who is in Family. Try again.").first()
      )
      .toBeVisible();
    await expect.element(box("Alice")).toBeChecked();
  });

  it("says so, with nothing to save, when the User has no Friend", async () => {
    serve({ friends: [], members: [] });
    await renderList();

    await openFamily();

    await expect
      .element(dialog().getByText("You have no Friend yet."))
      .toBeVisible();
    await expect
      .element(dialog().getByRole("button", { name: "Save" }))
      .not.toBeInTheDocument();
  });

  it("closes on Escape without saving", async () => {
    const sent = serve({ members: [] });
    await renderList();

    await openFamily();
    await box("Alice").click();
    await userEvent.keyboard("{Escape}");

    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([]);
  });
});
