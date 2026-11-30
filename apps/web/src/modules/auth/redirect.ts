import { Effect, Option, Schema, SchemaTransformation } from "effect";

// Any origin would do: only whether the redirect leaves it matters.
const APP_ORIGIN = "http://app.invalid";

const HOME = "/";

/**
 * Where Sign-in sends the User: the `redirect` search param when it is a path
 * of this app, `/` otherwise. A URL that would leave the app is ignored, so a
 * link cannot send a User elsewhere once signed in.
 */
const redirectAfterSignIn = (redirect: string): string => {
  if (!redirect.startsWith("/")) {
    return HOME;
  }

  // The URL parser reads `//host` and `/\host` as another origin, as a browser
  // would.
  const url = new URL(redirect, APP_ORIGIN);

  // Dot segments can normalize to `//host` too (`/.//host`): the path the
  // parser gives back must not read as another origin either.
  const path = `${url.pathname}${url.search}${url.hash}`;

  if (url.origin !== APP_ORIGIN || path.startsWith("//")) {
    return HOME;
  }

  return path;
};

const goHome = Effect.succeed(HOME);

/**
 * Where Sign-in sends the User, always a path of the app: a redirect that is
 * missing, not a string, or off the app decodes to `/`, never to an error.
 */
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

/** The search params of `/sign-in`. */
export const SignInSearch = Schema.Struct({ redirect: Redirect });
