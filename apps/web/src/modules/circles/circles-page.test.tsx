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

import { Toaster } from "@wishlist/ui/toast";

import { CirclesPage } from "#/modules/circles/circles-page.tsx";

vi.setConfig({ testTimeout: 15_000 });

interface WireCircle {
  readonly createdAt: string;
  readonly friendCount: number;
  readonly id: string;
  readonly name: string;
}

const circleOf = (
  name: string,
  friendCount: number,
  id: string
): WireCircle => ({
  createdAt: "2026-12-01T10:00:00.000Z",
  friendCount,
  id,
  name,
});

const FAMILY_ID = "0196f0c4-0000-7000-8000-00000000fa01";

const family = circleOf("Family", 3, FAMILY_ID);
const work = circleOf("Work", 1, "0196f0c4-0000-7000-8000-00000000fa02");
const book = circleOf("Book club", 0, "0196f0c4-0000-7000-8000-00000000fa03");

const InputSchema = Schema.Struct({ name: Schema.String });

type Input = typeof InputSchema.Type;

const decodeInput = Schema.decodeUnknownSync(Schema.NullOr(InputSchema));

interface Sent {
  readonly body: unknown;
  readonly method: string;
  readonly path: string;
}

interface Answer {
  readonly body?: unknown;
  readonly status: number;
}

/**
 * Serves `/api/circles` from `circles`, which a create, a rename and a delete
 * change as the server would, unless `refusal` answers them instead; reads
 * fail when `loadFails`. Returns the requests other than reads.
 */
const serve = ({
  circles: initial,
  loadFails = false,
  refusal,
}: {
  readonly circles: readonly WireCircle[];
  readonly loadFails?: boolean;
  readonly refusal?: Answer;
}) => {
  let circles = [...initial];
  const sent: Sent[] = [];

  const write = (method: string, path: string, body: Input | null): Answer => {
    const id = path.split("/")[3] ?? "";
    const name = body?.name ?? "";

    if (method === "POST") {
      const created = circleOf(name, 0, "0196f0c4-0000-7000-8000-00000000fa09");
      circles = [...circles, created];

      return { body: created, status: 201 };
    }

    if (method === "PUT") {
      circles = circles.map((circle) =>
        circle.id === id ? { ...circle, name } : circle
      );

      return { body: circles.find((circle) => circle.id === id), status: 200 };
    }

    circles = circles.filter((circle) => circle.id !== id);

    return { status: 204 };
  };

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      const { pathname } = new URL(request.url);

      if (request.method === "GET") {
        return loadFails
          ? Response.json({ message: "down" }, { status: 500 })
          : Response.json(circles);
      }

      const text = await request.text();
      const body = decodeInput(text === "" ? null : JSON.parse(text));
      sent.push({ body, method: request.method, path: pathname });

      const answer = refusal ?? write(request.method, pathname, body);

      return answer.body === undefined
        ? new Response(null, { status: answer.status })
        : Response.json(answer.body, { status: answer.status });
    })
  );

  return sent;
};

const renderPage = async () => {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({ component: CirclesPage }),
  });

  await render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })
      }
    >
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
};

/** The rows of the list, each as its text. */
const rows = () =>
  page
    .getByRole("list", { name: "Circles" })
    .getByRole("listitem")
    .elements()
    .map(({ textContent }) => textContent);

const dialog = () => page.getByRole("dialog");

const nameField = () => dialog().getByRole("textbox", { name: "Name" });

const createCircle = async (name: string) => {
  await page.getByRole("button", { name: "New Circle" }).first().click();
  await nameField().fill(name);
  await dialog().getByRole("button", { name: "Create" }).click();
};

const openFamilyAction = async (action: string) => {
  await page.getByRole("button", { name: "Actions for Family" }).click();
  await page.getByRole("menuitem", { name: action }).click();
};

const renameFamily = async (name: string) => {
  await openFamilyAction("Rename");
  await nameField().fill(name);
  await dialog().getByRole("button", { name: "Rename" }).click();
};

describe("the Circles page, its list", () => {
  it("lists the Circles with how many Friends each holds", async () => {
    serve({ circles: [book, family, work] });
    await renderPage();

    await expect
      .poll(rows)
      .toStrictEqual([
        "Book clubNo Friend yet",
        "Family3 Friends",
        "Work1 Friend",
      ]);
  });

  it("links back to the Friends", async () => {
    serve({ circles: [] });
    await renderPage();

    await expect
      .element(page.getByRole("link", { name: "Back to Friends" }))
      .toHaveAttribute("href", "/friends");
  });

  it("explains what a Circle is for when there is none, and creates the first", async () => {
    const sent = serve({ circles: [] });
    await renderPage();

    await expect.element(page.getByText("No Circle yet")).toBeVisible();
    await expect
      .element(page.getByText(/so you can share a Wishlist with them alone/u))
      .toBeVisible();

    // The empty state's own button, below the header's.
    await page.getByRole("button", { name: "New Circle" }).last().click();
    await nameField().fill("Family");
    await dialog().getByRole("button", { name: "Create" }).click();

    await expect.poll(rows).toStrictEqual(["FamilyNo Friend yet"]);
    expect(sent).toStrictEqual([
      { body: { name: "Family" }, method: "POST", path: "/api/circles" },
    ]);
  });

  it("offers to try again when the load fails", async () => {
    serve({ circles: [], loadFails: true });
    await renderPage();

    await expect
      .element(page.getByText("Could not load your Circles."))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Try again" }))
      .toBeVisible();
  });
});

describe("creating a Circle", () => {
  it("sends the trimmed name and shows the new Circle", async () => {
    const sent = serve({ circles: [work] });
    await renderPage();

    await createCircle("  Family  ");

    await expect.element(dialog()).not.toBeInTheDocument();
    await expect
      .poll(rows)
      .toStrictEqual(["Work1 Friend", "FamilyNo Friend yet"]);
    expect(sent).toStrictEqual([
      { body: { name: "Family" }, method: "POST", path: "/api/circles" },
    ]);
  });

  it("refuses an empty name without sending it", async () => {
    const sent = serve({ circles: [work] });
    await renderPage();

    await createCircle("   ");

    await expect.element(dialog().getByText("Enter a name.")).toBeVisible();
    expect(sent).toStrictEqual([]);
  });

  it("says on the field when the name is taken", async () => {
    serve({
      circles: [family],
      refusal: { body: { _tag: "CircleNameTaken" }, status: 409 },
    });
    await renderPage();

    await createCircle("family");

    await expect
      .element(dialog().getByText("You already have a Circle with this name."))
      .toBeVisible();
    await expect.element(nameField()).toHaveAttribute("aria-invalid", "true");
  });

  it("says on the field when the User holds 20 Circles", async () => {
    serve({
      circles: [family],
      refusal: { body: { _tag: "CircleLimitReached" }, status: 409 },
    });
    await renderPage();

    await createCircle("Neighbours");

    await expect
      .element(
        dialog().getByText(
          "You already have 20 Circles, the most you can own. Delete one to create another."
        )
      )
      .toBeVisible();
    await expect.element(nameField()).toHaveAttribute("aria-invalid", "true");
  });
});

describe("renaming a Circle", () => {
  it("starts from its name, then sends the new one and shows it", async () => {
    const sent = serve({ circles: [family] });
    await renderPage();

    await openFamilyAction("Rename");
    await expect.element(nameField()).toHaveValue("Family");
    await nameField().fill("Close family");
    await dialog().getByRole("button", { name: "Rename" }).click();

    await expect.element(dialog()).not.toBeInTheDocument();
    await expect.poll(rows).toStrictEqual(["Close family3 Friends"]);
    expect(sent).toStrictEqual([
      {
        body: { name: "Close family" },
        method: "PUT",
        path: `/api/circles/${FAMILY_ID}/name`,
      },
    ]);
  });

  it("says on the field when the name is taken", async () => {
    serve({
      circles: [family, work],
      refusal: { body: { _tag: "CircleNameTaken" }, status: 409 },
    });
    await renderPage();

    await renameFamily("work");

    await expect
      .element(dialog().getByText("You already have a Circle with this name."))
      .toBeVisible();
    await expect.element(nameField()).toHaveAttribute("aria-invalid", "true");
  });

  it("says so when the Circle no longer exists", async () => {
    serve({
      circles: [family],
      refusal: { body: { _tag: "CircleNotFound" }, status: 404 },
    });
    await renderPage();

    await renameFamily("Close family");

    await expect
      .element(dialog().getByText("This Circle no longer exists.").first())
      .toBeVisible();
  });
});

describe("deleting a Circle", () => {
  it("asks first, saying what becomes of its Friends and Wishlists, then deletes it", async () => {
    const sent = serve({ circles: [family, work] });
    await renderPage();

    await openFamilyAction("Delete");
    const confirmation = page.getByRole("alertdialog");

    await expect
      .element(confirmation.getByRole("heading"))
      .toHaveTextContent("Delete Family?");
    await expect
      .element(confirmation.getByText("Its Friends stay your Friends."))
      .toBeVisible();
    await expect
      .element(
        confirmation.getByText(
          "A Wishlist shared only with this Circle becomes Only me."
        )
      )
      .toBeVisible();

    await confirmation.getByRole("button", { name: "Delete" }).click();

    await expect.element(page.getByText("Family is deleted.")).toBeVisible();
    await expect.poll(rows).toStrictEqual(["Work1 Friend"]);
    expect(sent).toStrictEqual([
      { body: null, method: "DELETE", path: `/api/circles/${FAMILY_ID}` },
    ]);
  });

  it("deletes nothing when the User cancels", async () => {
    const sent = serve({ circles: [family] });
    await renderPage();

    await openFamilyAction("Delete");
    await page.getByRole("button", { name: "Cancel" }).click();

    await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
    expect(sent).toStrictEqual([]);
  });

  it("stays open with an error when the delete fails", async () => {
    serve({ circles: [family], refusal: { body: {}, status: 500 } });
    await renderPage();

    await openFamilyAction("Delete");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();

    await expect
      .element(page.getByText("Could not delete Family. Try again."))
      .toBeVisible();
    await expect.element(page.getByRole("alertdialog")).toBeVisible();
  });
});
