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

  it("follows the order of the tabs between their pages", () => {
    expect(navigationMove(at("/"), at("/friends"))).toBe("next");
    expect(navigationMove(at("/friends"), at("/account"))).toBe("next");
    expect(navigationMove(at("/reserved"), at("/"))).toBe("previous");
    expect(navigationMove(at("/account"), at("/friends"))).toBe("previous");
  });

  it("places Notifications between Reserved and Account", () => {
    expect(navigationMove(at("/reserved"), at("/notifications"))).toBe("next");
    expect(navigationMove(at("/notifications"), at("/account"))).toBe("next");
    expect(navigationMove(at("/account"), at("/notifications"))).toBe(
      "previous"
    );
    expect(navigationMove(at("/notifications"), at("/"))).toBe("previous");
  });

  it("opens a page under the current one", () => {
    expect(navigationMove(at("/friends"), at("/friends/alice"))).toBe("open");
    expect(navigationMove(at("/admin"), at("/admin/users"))).toBe("open");
  });

  it("opens one of my Wishlists from My Wishlists, and closes back to it", () => {
    expect(navigationMove(at("/"), at("/wishlists/birthday"))).toBe("open");
    expect(navigationMove(at("/wishlists/birthday"), at("/"))).toBe("close");
  });

  it("closes back to the page above", () => {
    expect(navigationMove(at("/friends/alice"), at("/friends"))).toBe("close");
  });

  it("fades between pages that are neither tabs nor above one another", () => {
    expect(navigationMove(at("/friends/alice"), at("/reserved"))).toBe("fade");
    expect(navigationMove(at("/friends/alice"), at("/friends/bob"))).toBe(
      "fade"
    );
    expect(navigationMove(at("/sign-in"), at("/"))).toBe("fade");
    expect(navigationMove(at("/account"), at("/admin"))).toBe("fade");
  });

  it("does not take a path that starts the same for a page under it", () => {
    expect(navigationMove(at("/friends"), at("/friendsfoo"))).toBe("fade");
  });
});
