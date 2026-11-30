import { stripSearchParams } from "@tanstack/react-router";
import { Effect, Option, Schema, SchemaTransformation } from "effect";

const APP_ORIGIN = "http://app.invalid";

const HOME = "/";

const redirectAfterSignIn = (redirect: string): string => {
  if (!redirect.startsWith("/")) {
    return HOME;
  }

  const url = new URL(redirect, APP_ORIGIN);

  // `/.//host` normalizes to `//host`, which a browser reads as another origin.
  const path = `${url.pathname}${url.search}${url.hash}`;

  if (url.origin !== APP_ORIGIN || path.startsWith("//")) {
    return HOME;
  }

  return path;
};

const goHome = Effect.succeed(HOME);

/** A redirect off the app, missing or not a string decodes to `/`, not to an error. */
const Redirect = Schema.String.pipe(
  Schema.decode(
    SchemaTransformation.transform({
      decode: redirectAfterSignIn,
      encode: (path: string) => path,
    })
  ),
  Schema.catchDecoding(() => Effect.succeed(Option.some(HOME))),
  Schema.withDecodingDefaultKey(goHome)
);

/** The search params of `/sign-in` and `/sign-up`: where to land once signed in. */
export const RedirectSearch = Schema.Struct({ redirect: Redirect });

/** `redirect` defaults to `/`, so a URL to `/sign-in` or `/sign-up` leaves it out then. */
export const stripRedirectHome = stripSearchParams<typeof RedirectSearch.Type>({
  redirect: HOME,
});
