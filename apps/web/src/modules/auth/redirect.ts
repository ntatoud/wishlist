// Any origin would do: only whether the redirect leaves it matters.
const APP_ORIGIN = "http://app.invalid";

const HOME = "/";

/**
 * Where Sign-in sends the User: the `redirect` search param when it is a path
 * of this app, `/` otherwise. A URL that would leave the app is ignored, so a
 * link cannot send a User elsewhere once signed in.
 */
export const redirectAfterSignIn = (redirect: string | undefined): string => {
  if (redirect === undefined || !redirect.startsWith("/")) {
    return HOME;
  }

  // The URL parser reads `//host` and `/\host` as another origin, as a browser
  // would.
  const url = new URL(redirect, APP_ORIGIN);

  if (url.origin !== APP_ORIGIN) {
    return HOME;
  }

  return `${url.pathname}${url.search}${url.hash}`;
};
