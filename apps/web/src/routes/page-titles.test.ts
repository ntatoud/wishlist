import type { AnyRoute } from "@tanstack/react-router";
import { Schema } from "effect";
import { describe, expect, it, vi } from "vite-plus/test";

import { getRouter } from "#/router.tsx";

// The route tree imports the API's handler, which reads the server's env as it
// loads. These tests only read the routes, and never call the API.
vi.mock(import("@wishlist/server/handler"), () => ({
  handler: vi.fn<() => never>(),
}));

const router = getRouter();
const routes: readonly AnyRoute[] = Object.values(router.routesById);

/**
 * A route renders a page when it has a component and no child route; the
 * root renders the 404 page.
 */
const rendersPage = (route: AnyRoute) => {
  const children: unknown = route.children;

  return (
    route.isRoot ||
    (route.options.component !== undefined &&
      Object.keys(children ?? {}).length === 0)
  );
};

/** What a `head` returns, as far as its title goes. */
const Head = Schema.Struct({
  meta: Schema.optional(
    Schema.Array(
      Schema.UndefinedOr(
        Schema.Struct({ title: Schema.optional(Schema.String) })
      )
    )
  ),
});

/** What a `head` reads, before any data is loaded. */
const [rootMatch] = router.matchRoutes("/");

const NO_DATA = {
  loaderData: undefined,
  match: { ...rootMatch, context: { forbidden: false } },
  matches: [],
  params: {},
};

/** The title the `head` of `route` gives, before any data is loaded. */
const titleOf = async (route: AnyRoute): Promise<string | undefined> => {
  const result: unknown = await route.options.head?.(NO_DATA);

  const { meta = [] } = Schema.decodeUnknownSync(Schema.UndefinedOr(Head))(
    result
  ) ?? { meta: [] };

  return meta.map((tag) => tag?.title).find((title) => title !== undefined);
};

describe("every route that renders a page", () => {
  it("titles the tab in its head", async () => {
    const pages = routes.filter((route) => rendersPage(route));

    const titles = await Promise.all(
      pages.map(async (route) => await titleOf(route))
    );

    const untitled = pages.flatMap((route, index) =>
      (titles[index] ?? "").trim() === "" ? [String(route.id)] : []
    );

    expect(untitled).toStrictEqual([]);
  });
});
