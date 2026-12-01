import { describe, expect, it } from "vite-plus/test";

import { navigationMove } from "#/modules/app/view-transition.ts";

const at = (pathname: string) => ({ pathname });

describe(navigationMove, () => {
  it("does not move on the first page", () => {
    expect(navigationMove(undefined, at("/"))).toBeUndefined();
  });

  it("does not move when only the search or the hash changes", () => {
    expect(navigationMove(at("/friends"), at("/friends"))).toBeUndefined();
  });

  it("pushes a page under the current one", () => {
    expect(navigationMove(at("/friends"), at("/friends/alice"))).toBe("push");
    expect(navigationMove(at("/admin"), at("/admin/users"))).toBe("push");
  });

  it("pops back up to the page above", () => {
    expect(navigationMove(at("/friends/alice"), at("/friends"))).toBe("pop");
  });

  it("fades between the tabs, the home page among them", () => {
    expect(navigationMove(at("/"), at("/friends"))).toBe("fade");
    expect(navigationMove(at("/friends"), at("/"))).toBe("fade");
    expect(navigationMove(at("/friends"), at("/reserved"))).toBe("fade");
  });

  it("fades between pages that are not above one another", () => {
    expect(navigationMove(at("/friends/alice"), at("/friends/bob"))).toBe(
      "fade"
    );
    expect(navigationMove(at("/friends/alice"), at("/reserved"))).toBe("fade");
    expect(navigationMove(at("/sign-in"), at("/"))).toBe("fade");
  });

  it("does not take a path that starts the same for a page under it", () => {
    expect(navigationMove(at("/friends"), at("/friendsfoo"))).toBe("fade");
  });
});
