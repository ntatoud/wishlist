import { Effect, Option, Schema, SchemaTransformation } from "effect";

const APP_ORIGIN = "http://app.invalid";

export const HOME = "/";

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

export const SignInSearch = Schema.Struct({ redirect: Redirect });
