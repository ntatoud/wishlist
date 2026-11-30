import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";

import { getRouter } from "#/router.tsx";

const hrefTo = (redirect: string): string => {
  const router = getRouter();
  // Node has no browser history to start the router from.
  router.update({ ...router.options, history: createMemoryHistory() });

  return router.buildLocation({ search: { redirect }, to: "/sign-in" }).href;
};

describe("a link to /sign-in", () => {
  it("leaves out a redirect to /", () => {
    expect(hrefTo("/")).toBe("/sign-in");
  });

  it("keeps a redirect to another path", () => {
    expect(hrefTo("/lists/42")).toBe("/sign-in?redirect=%2Flists%2F42");
  });
});
