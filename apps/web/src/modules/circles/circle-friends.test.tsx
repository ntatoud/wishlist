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

/**
 * Serves one Circle, Family, holding `members`, which a remove changes unless
 * `failWith` answers it instead. Returns the requests other than reads.
 */
const serve = ({
  failWith,
  members: initial,
}: {
  readonly failWith?: number;
  readonly members: readonly ReturnType<typeof friendOf>[];
}) => {
  let members = [...initial];
  const sent: string[] = [];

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
        return Response.json(
          path === "/api/circles"
            ? [
                {
                  createdAt: "2026-12-01T10:00:00.000Z",
                  friendCount: members.length,
                  id: FAMILY,
                  name: "Family",
                },
              ]
            : members
        );
      }

      sent.push(`${request.method} ${path}`);

      if (failWith !== undefined) {
        return new Response(null, { status: failWith });
      }

      members = members.filter(({ handle }) => !path.endsWith(`/${handle}`));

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

/** The Friends listed in the open Circle, each as its text, without the avatar. */
const members = () =>
  dialog()
    .getByRole("list", { name: "Family" })
    .getByRole("listitem")
    .elements()
    .map((item) =>
      [...item.querySelectorAll(":scope > :not([aria-hidden])")]
        .map(({ textContent }) => textContent)
        .join("")
    );

const openFamily = async () => {
  await page.getByRole("button", { name: /^Family/u }).click();
};

describe("a Circle, opened from the Circles page", () => {
  it("lists its Friends", async () => {
    serve({ members: [alice, bob] });
    await renderList();

    await openFamily();

    await expect
      .element(dialog().getByRole("heading"))
      .toHaveTextContent("Family");
    await expect.poll(members).toStrictEqual(["Alice@alice", "Bob@bob"]);
  });

  it("takes a Friend out of it, and counts one Friend less", async () => {
    const sent = serve({ members: [alice, bob] });
    await renderList();

    await openFamily();
    await dialog()
      .getByRole("button", { name: "Remove Alice from Family" })
      .click();

    await expect
      .element(page.getByText("Alice is out of Family."))
      .toBeVisible();
    await expect.poll(members).toStrictEqual(["Bob@bob"]);
    expect(sent).toStrictEqual([`DELETE /api/circles/${FAMILY}/friends/alice`]);

    await userEvent.keyboard("{Escape}");
    await expect
      .element(page.getByRole("button", { name: /^Family/u }))
      .toHaveTextContent("Family1 Friend");
  });

  it("says each removal done when two follow each other", async () => {
    const sent = serve({ members: [alice, bob] });
    await renderList();

    await openFamily();
    await dialog()
      .getByRole("button", { name: "Remove Alice from Family" })
      .click();
    await dialog()
      .getByRole("button", { name: "Remove Bob from Family" })
      .click();

    await expect
      .element(page.getByText("Alice is out of Family."))
      .toBeVisible();
    await expect.element(page.getByText("Bob is out of Family.")).toBeVisible();
    await expect.poll(members).toStrictEqual([]);
    expect(sent).toHaveLength(2);
  });

  it("says so when it holds nobody", async () => {
    serve({ members: [] });
    await renderList();

    await openFamily();

    await expect
      .element(
        dialog().getByText(
          "No Friend in Family yet. Add one from a Friend's menu."
        )
      )
      .toBeVisible();
  });

  it("keeps the Friend and says so when the remove fails", async () => {
    serve({ failWith: 500, members: [alice] });
    await renderList();

    await openFamily();
    await dialog()
      .getByRole("button", { name: "Remove Alice from Family" })
      .click();

    await expect
      .element(page.getByText("Could not remove Alice from Family. Try again."))
      .toBeVisible();
    await expect.poll(members).toStrictEqual(["Alice@alice"]);
  });
});
