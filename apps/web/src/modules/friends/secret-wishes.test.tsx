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

import { FriendWishlist } from "#/modules/friends/friend-wishlist.tsx";

vi.setConfig({ testTimeout: 15_000 });

const WISHLIST_ID = "0196f0c4-0000-7000-8000-00000000000a";

const ME = { displayName: "Me", id: "0196f0c4-0000-7000-8000-0000000000e0" };

const BOB = { displayName: "Bob", id: "0196f0c4-0000-7000-8000-0000000000b0" };

const scarf = {
  addedBy: ME,
  contentUpdatedAt: "2026-11-30T10:00:00.000Z",
  createdAt: "2026-11-30T10:00:00.000Z",
  id: "0196f0c4-0000-7000-8000-000000000c01",
  imageUrl: null,
  isMine: true,
  note: "The red one she saw",
  price: 2500,
  reservation: {
    comment: null,
    isMine: false,
    reserver: BOB,
    updatedSinceReserved: false,
  },
  title: "A scarf",
  url: null,
};

const book = {
  ...scarf,
  addedBy: BOB,
  id: "0196f0c4-0000-7000-8000-000000000c02",
  isMine: false,
  note: null,
  price: null,
  reservation: null,
  title: "A book",
};

type SecretWish = Omit<typeof scarf, "note" | "price" | "reservation"> & {
  readonly note: string | null;
  readonly price: number | null;
  readonly reservation: (typeof scarf)["reservation"] | null;
};

interface Sent {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

/**
 * Serves a Wishlist of Alice with no Wish of hers and `secretWishes`, and
 * answers every other request with `answer`. Returns those requests.
 */
const serveSecretWishes = (
  secretWishes: readonly SecretWish[],
  answer: { readonly status: number; readonly body?: unknown }
) => {
  const sent: Sent[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);

      if (request.method === "GET") {
        return Response.json({
          owner: { displayName: "Alice", handle: "alice", id: "0196f0c4-a11c" },
          wishlist: {
            currency: "EUR",
            id: WISHLIST_ID,
            name: "Birthday",
            secretWishes,
            sharedWithAllFriends: true,
            wishes: [],
          },
        });
      }

      const text = await request.text();

      sent.push({
        body: text === "" ? undefined : JSON.parse(text),
        method: request.method,
        path: new URL(request.url).pathname,
      });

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
    routeTree: createRootRoute({
      component: () => (
        <FriendWishlist handle="alice" wishlistId={WISHLIST_ID} />
      ),
    }),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
};

const section = () => page.getByRole("region", { name: "Added by Friends" });

const card = (title: string) => section().getByRole("article", { name: title });

const addedScarf = { ...scarf, reservation: null };

/** Adds a Secret Wish named "A scarf", leaving the choice as `choose` sets it. */
const addScarf = async (choose: () => Promise<void>) => {
  await section().getByRole("button", { name: "Add a Secret Wish" }).click();

  const dialog = page.getByRole("dialog", { name: "Add a Secret Wish" });

  await expect
    .element(
      dialog.getByText("Alice will never see it; their other Friends will.")
    )
    .toBeVisible();
  await dialog.getByLabelText("Title").fill("A scarf");
  await dialog.getByLabelText("Price in EUR (optional)").fill("25");
  await choose();
  await dialog.getByRole("button", { name: "Add" }).click();
  await expect.element(dialog).not.toBeInTheDocument();
};

describe("the Secret Wishes of a Friend's Wishlist", () => {
  it("lists them below the Owner's Wishes, with who added each and its Reservation", async () => {
    serveSecretWishes([scarf, book], { status: 500 });

    await renderPage();

    await expect
      .element(section().getByText("Alice can't see these"))
      .toBeVisible();
    await expect
      .element(card("A scarf").getByText("Added by you"))
      .toBeVisible();
    await expect
      .element(card("A scarf").getByText("Reserved by Bob"))
      .toBeVisible();
    await expect
      .element(card("A book").getByText("Added by Bob"))
      .toBeVisible();
    await expect
      .element(card("A book").getByRole("button", { name: "Reserve" }))
      .toBeVisible();
    await expect
      .element(
        card("A scarf").getByRole("button", { name: "Your Secret Wish" })
      )
      .toBeVisible();
    await expect
      .element(card("A book").getByRole("button", { name: "Your Secret Wish" }))
      .not.toBeInTheDocument();
  });

  it("says how to add one while there is none", async () => {
    serveSecretWishes([], { status: 500 });

    await renderPage();

    await expect
      .element(
        section().getByText(
          "Something Alice mentioned but never added? Add it here."
        )
      )
      .toBeVisible();
  });
});

describe("adding a Secret Wish", () => {
  it("gives it by default", async () => {
    const sent = serveSecretWishes([], { body: scarf, status: 201 });

    await renderPage();
    await addScarf(async () => {
      await expect
        .element(page.getByRole("radio", { name: "I'm giving it" }))
        .toBeChecked();
    });

    expect(sent).toStrictEqual([
      {
        body: {
          imageUrl: null,
          note: null,
          price: 2500,
          reserve: true,
          title: "A scarf",
          url: null,
        },
        method: "POST",
        path: `/api/friends/alice/wishlists/${WISHLIST_ID}/secret-wishes`,
      },
    ]);
  });

  it("leaves it free with Just so you know", async () => {
    const sent = serveSecretWishes([], { body: addedScarf, status: 201 });

    await renderPage();
    await addScarf(async () => {
      await page.getByRole("radio", { name: "Just so you know" }).click();
    });

    expect(sent[0]?.body).toMatchObject({ reserve: false, title: "A scarf" });
  });
});

describe("changing a Secret Wish I added", () => {
  it("edits it from its menu, without the choice of giving it", async () => {
    const sent = serveSecretWishes([scarf], { body: scarf, status: 200 });

    await renderPage();
    await card("A scarf")
      .getByRole("button", { name: "Your Secret Wish" })
      .click();
    await page.getByRole("menuitem", { name: "Edit" }).click();

    const dialog = page.getByRole("dialog", { name: "Edit this Secret Wish" });

    await expect.element(dialog.getByLabelText("Title")).toHaveValue("A scarf");
    await expect
      .element(dialog.getByRole("radiogroup"))
      .not.toBeInTheDocument();
    await dialog.getByLabelText("Title").fill("A red scarf");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect.element(dialog).not.toBeInTheDocument();

    expect(sent).toStrictEqual([
      {
        body: {
          imageUrl: null,
          note: "The red one she saw",
          price: 2500,
          title: "A red scarf",
          url: null,
        },
        method: "PUT",
        path: `/api/secret-wishes/${scarf.id}`,
      },
    ]);
  });

  it("says why it cannot delete one another Friend holds", async () => {
    const sent = serveSecretWishes([scarf], {
      body: { _tag: "SecretWishReserved" },
      status: 409,
    });

    await renderPage();
    await card("A scarf")
      .getByRole("button", { name: "Your Secret Wish" })
      .click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page
      .getByRole("alertdialog", { name: "Delete A scarf?" })
      .getByRole("button", { name: "Delete" })
      .click();

    await expect
      .element(
        page.getByText(
          "Another Friend reserved it: you can delete it once they cancel."
        )
      )
      .toBeVisible();
    await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
    expect(sent).toStrictEqual([
      {
        body: undefined,
        method: "DELETE",
        path: `/api/secret-wishes/${scarf.id}`,
      },
    ]);
  });
});

// A press during a popup's exit animation lands on what fades out.
const allClosed = async () => {
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
};

describe("the dialogs of the Secret Wishes, shared by every one", () => {
  it("open for the Secret Wish they came from, or empty to add one, and give the focus back", async () => {
    const mittens = {
      ...scarf,
      id: "0196f0c4-0000-7000-8000-000000000c03",
      reservation: null,
      title: "Mittens",
    };

    serveSecretWishes([scarf, mittens], { status: 500 });

    await renderPage();

    const menuOf = (title: string) =>
      card(title).getByRole("button", { name: "Your Secret Wish" });

    const title = page.getByRole("dialog").getByLabelText("Title");

    await menuOf("Mittens").click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await expect.element(title).toHaveValue("Mittens");
    await userEvent.keyboard("{Escape}");
    await expect.element(menuOf("Mittens")).toHaveFocus();
    await allClosed();

    const add = section().getByRole("button", { name: "Add a Secret Wish" });
    await add.click();
    await expect.element(title).toHaveValue("");
    await expect
      .element(page.getByRole("dialog").getByRole("radiogroup"))
      .toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(add).toHaveFocus();
    await allClosed();

    await menuOf("A scarf").click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page
      .getByRole("alertdialog", { name: "Delete A scarf?" })
      .getByRole("button", { name: "Cancel" })
      .click();
    await expect.element(menuOf("A scarf")).toHaveFocus();
  });
});
