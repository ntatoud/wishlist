import type { ParsedLocation } from "@tanstack/react-router";

/**
 * How a navigation moves, named as a view transition type that
 * `src/styles.css` animates. `push` opens a page under the current one (a
 * Friend's Wishlist from Friends), `pop` goes back up to it; every other move
 * (a tab, a redirect, the public pages) is a `fade`. The tabs are top-level
 * pages side by side, `/` among them: only a page under a tab slides.
 */
export type NavigationMove = "fade" | "pop" | "push";

const isUnder = (pathname: string, parent: string) =>
  parent !== "/" && pathname.startsWith(`${parent}/`);

/**
 * The move from one page to another, or `undefined` when the page stays (only
 * its search or hash changed) or nothing was on screen before.
 */
export const navigationMove = (
  from: Pick<ParsedLocation, "pathname"> | undefined,
  to: Pick<ParsedLocation, "pathname">
): NavigationMove | undefined => {
  if (from === undefined || from.pathname === to.pathname) {
    return undefined;
  }

  if (isUnder(to.pathname, from.pathname)) {
    return "push";
  }

  if (isUnder(from.pathname, to.pathname)) {
    return "pop";
  }

  return "fade";
};

/**
 * Whether the browser animated the last navigation itself: a swipe back on a
 * phone already slid the page, so a second animation would play it twice.
 */
let browserAnimated = false;

// The Navigation API: a browser without it never says, and animates twice.
if (typeof window !== "undefined" && "navigation" in window) {
  window.navigation.addEventListener("navigate", (event) => {
    browserAnimated = event.hasUAVisualTransition;
  });
}

/**
 * The router's `defaultViewTransition`. Its type is the router's
 * `ViewTransitionOptions`, which the package does not export, and deriving it
 * from `NavigateOptions` loops through the router's registration.
 */
export const viewTransition = {
  types: ({
    fromLocation,
    toLocation,
  }: {
    readonly fromLocation?: ParsedLocation;
    readonly toLocation: ParsedLocation;
  }): [NavigationMove] | false => {
    const move = browserAnimated
      ? undefined
      : navigationMove(fromLocation, toLocation);

    return move === undefined ? false : [move];
  },
};
