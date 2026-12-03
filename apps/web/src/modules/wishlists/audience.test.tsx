import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { SetAudience } from "@wishlist/contracts/wishlists/audience";
import { NewWishlist } from "@wishlist/contracts/wishlists/wishlist";

import { MyWishlistsPage } from "#/modules/wishlists/my-wishlists-page.tsx";
import { WishlistById } from "#/modules/wishlists/wishlist-by-id.tsx";

vi.setConfig({ testTimeout: 15_000 });

const decodeNewWishlist = Schema.decodeUnknownSync(NewWishlist);

const decodeSetAudience = Schema.decodeUnknownSync(SetAudience);

type AudienceJson = (typeof SetAudience.Type)["audience"];

const ID = "0196f0c4-0000-7000-8000-00000000000a";

const CREATED_ID = "0196f0c4-0000-7000-8000-00000000000d";

const FAMILY = "0196f0c4-0000-7000-8000-0000000000c1";

const ALEX = "0196f0c4-0000-7000-8000-0000000000f1";

const SAM = "0196f0c4-0000-7000-8000-0000000000f2";

/** Who is in Family, as the fake server knows it. */
const FAMILY_FRIENDS = [ALEX, SAM];

/** An Audience as the server reads it back: a Some counts its Friends once. */
const readBack = (audience: AudienceJson) =>
  audience.kind === "some"
    ? {
        ...audience,
        friendCount: new Set([
          ...audience.friendIds,
          ...audience.circleIds.flatMap((id) =>
            id === FAMILY ? FAMILY_FRIENDS : []
          ),
        ]).size,
      }
    : audience;

const circles = [
  {
    createdAt: "2026-11-01T10:00:00.000Z",
    friendCount: 2,
    id: FAMILY,
    name: "Family",
  },
];

const friends = [
  {
    displayName: "Alex",
    friendsSince: "2026-11-01T10:00:00.000Z",
    handle: "alex",
    id: ALEX,
    pictureHash: null,
  },
  {
    displayName: "Sam",
    friendsSince: "2026-11-01T10:00:00.000Z",
    handle: "sam",
    id: SAM,
    pictureHash: null,
  },
];

/**
 * Answers the API as a server holding one Wishlist, Birthday, of `audience`,
 * one Circle and two Friends would: a create or a PUT of the Audience changes
 * what the list reads back. Keeps the body of each create and each PUT.
 */
const serve = (audience: AudienceJson | null) => {
  const sent: (typeof NewWishlist.Type | typeof SetAudience.Type)[] = [];

  let wishlists =
    audience === null
      ? []
      : [
          {
            audience: readBack(audience),
            createdAt: "2026-11-30T10:00:00.000Z",
            currency: "EUR",
            eventDate: null,
            id: ID,
            name: "Birthday",
          },
        ];

  const answer = async (request: Request) => {
    const { pathname } = new URL(request.url);

    if (request.method === "POST" && pathname === "/api/wishlists") {
      const payload = decodeNewWishlist(await request.json());
      sent.push(payload);

      const created = {
        audience: readBack(payload.audience ?? { kind: "all-friends" }),
        createdAt: "2026-12-02T10:00:00.000Z",
        currency: payload.currency,
        eventDate: null,
        id: CREATED_ID,
        name: payload.name,
      };

      wishlists = [...wishlists, created];

      return Response.json(created, { status: 201 });
    }

    if (request.method === "PUT" && pathname.endsWith("/audience")) {
      const payload = decodeSetAudience(await request.json());
      sent.push(payload);
      wishlists = wishlists.map((wishlist) => ({
        ...wishlist,
        audience: readBack(payload.audience),
      }));

      return Response.json(wishlists[0]);
    }

    if (pathname === "/api/wishlists") {
      return Response.json(
        wishlists.map((wishlist) => ({
          ...wishlist,
          isPast: false,
          wishCount: 0,
        }))
      );
    }

    if (pathname === "/api/circles") {
      return Response.json(circles);
    }

    if (pathname === "/api/friends") {
      return Response.json(friends);
    }

    return Response.json([]);
  };

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(
      async (input, init) => await answer(new Request(input, init))
    )
  );

  return sent;
};

const renderAt = async (path: string) => {
  const root = createRootRoute();

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [path] }),
    routeTree: root.addChildren([
      createRoute({
        component: MyWishlistsPage,
        getParentRoute: () => root,
        path: "/",
      }),
      createRoute({
        component: () => <WishlistById id={ID} />,
        getParentRoute: () => root,
        path: "/wishlists/$id",
      }),
    ]),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

const dialog = () => page.getByRole("dialog");

const chooseAudience = async (kind: string) => {
  await dialog().getByRole("combobox", { name: "Who sees it" }).click();
  await page.getByRole("option", { name: kind }).click();
};

const tick = async (name: string) => {
  await dialog().getByRole("checkbox", { name }).click();
};

const fillCreate = async () => {
  await page.getByRole("button", { name: "Create a Wishlist" }).click();
  await dialog().getByLabelText("Name").fill("Christmas");
};

const submitCreate = async () => {
  await dialog().getByRole("button", { name: "Create" }).click();
};

const openAudience = async () => {
  await page.getByRole("button", { name: "Wishlist menu" }).click();
  await page.getByRole("menuitem", { name: "Who sees it" }).click();
};

const shown = (text: string) => page.getByText(text, { exact: true });

describe("the Audience of a new Wishlist", () => {
  it("is All Friends when left alone", async () => {
    const sent = serve(null);

    await renderAt("/");
    await fillCreate();
    await expect
      .element(dialog().getByRole("combobox", { name: "Who sees it" }))
      .toHaveTextContent("All Friends");
    await submitCreate();

    await expect.poll(() => sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ audience: { kind: "all-friends" } });
  });

  it("is Only me when chosen", async () => {
    const sent = serve(null);

    await renderAt("/");
    await fillCreate();
    await chooseAudience("Only me");
    await submitCreate();

    await expect.poll(() => sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ audience: { kind: "only-me" } });
  });

  it("is Some with the Circles and Friends ticked", async () => {
    const sent = serve(null);

    await renderAt("/");
    await fillCreate();
    await chooseAudience("Some");
    await tick("Family");
    await tick("Sam");
    await submitCreate();

    await expect.poll(() => sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      audience: { circleIds: [FAMILY], friendIds: [SAM], kind: "some" },
    });
  });

  it("lists each Circle with its count and each Friend with their Handle, as a Circle's Friends do", async () => {
    serve(null);

    await renderAt("/");
    await fillCreate();
    await chooseAudience("Some");

    await expect
      .element(dialog().getByRole("checkbox", { name: "Family" }))
      .toHaveAccessibleDescription("2 Friends");
    await expect
      .element(dialog().getByRole("checkbox", { name: "Alex" }))
      .toHaveAccessibleDescription("@alex");
  });

  it("refuses a Some with nobody ticked", async () => {
    const sent = serve(null);

    await renderAt("/");
    await fillCreate();
    await chooseAudience("Some");
    await expect.element(dialog().getByText("Alex")).toBeVisible();
    await submitCreate();

    await expect
      .element(
        dialog().getByText("Pick at least one Circle or Friend.").first()
      )
      .toBeVisible();
    expect(sent).toStrictEqual([]);
  });
});

describe("who sees a Wishlist of mine", () => {
  it("says Only me on its card on My Wishlists", async () => {
    serve({ kind: "only-me" });

    await renderAt("/");

    await expect.element(shown("Only me")).toBeVisible();
  });

  it("sums up a Some on its card, each Friend once though also in a Circle", async () => {
    serve({ circleIds: [FAMILY], friendIds: [ALEX, SAM], kind: "some" });

    await renderAt("/");

    await expect.element(shown("Some: 2 Friends")).toBeVisible();
  });

  it("changes from the menu, and the header says so", async () => {
    const sent = serve({ kind: "all-friends" });

    await renderAt(`/wishlists/${ID}`);
    await expect.element(shown("All Friends")).toBeVisible();
    await openAudience();
    await chooseAudience("Only me");
    await dialog().getByRole("button", { name: "Save" }).click();

    await expect.element(shown("Only me")).toBeVisible();
    expect(sent).toStrictEqual([{ audience: { kind: "only-me" } }]);
  });

  it("starts from the Some set, and saves what is ticked", async () => {
    const sent = serve({ circleIds: [], friendIds: [ALEX], kind: "some" });

    await renderAt(`/wishlists/${ID}`);
    await expect.element(shown("Some: 1 Friend")).toBeVisible();
    await openAudience();
    await expect
      .element(dialog().getByRole("checkbox", { name: "Alex" }))
      .toBeChecked();
    await tick("Family");
    await tick("Alex");
    await dialog().getByRole("button", { name: "Save" }).click();

    await expect.element(shown("Some: 2 Friends")).toBeVisible();
    expect(sent).toStrictEqual([
      { audience: { circleIds: [FAMILY], friendIds: [], kind: "some" } },
    ]);
  });
});
