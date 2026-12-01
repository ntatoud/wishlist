import { Config, Effect, Exit, Schema } from "effect";

const PositiveInt = Schema.Int.check(Schema.isGreaterThan(0));

declare global {
  /**
   * The URL of the Netlify deploy this bundle was built for, baked in by its
   * build (apps/web/vite.config.ts): a Netlify function sees no
   * DEPLOY_PRIME_URL, so a Deploy Preview could not otherwise tell its own
   * origin. Undefined in any other build, under Vitest and under plain Node.
   */
  var __NETLIFY_DEPLOY_URL__: string | undefined;
  /**
   * The Netlify deploy context this bundle was built for (`production`,
   * `deploy-preview`, ...), baked in the same way: a function sees no
   * CONTEXT. Undefined outside a Netlify build.
   */
  var __NETLIFY_CONTEXT__: string | undefined;
}

const netlifyDeployUrl = globalThis.__NETLIFY_DEPLOY_URL__;

/**
 * The origin the browser reaches the app on. yielded checks the Origin of auth
 * requests against it, and its cookies are Secure unless it is loopback HTTP.
 * On Netlify, APP_URL may stay unset: the deploy's own URL stands in.
 */
export const AppUrl =
  netlifyDeployUrl === undefined
    ? Config.URL("APP_URL")
    : Config.URL("APP_URL").pipe(Config.withDefault(new URL(netlifyDeployUrl)));

/**
 * The Postgres the server stores its data in. On Netlify, NETLIFY_DB_URL (set
 * by Netlify Database) stands in for an unset DATABASE_URL: it points each
 * Deploy Preview at its own branch of the production database.
 */
export const DatabaseEnv = Config.all({
  maxConnections: Config.schema(PositiveInt, "DATABASE_MAX_CONNECTIONS").pipe(
    Config.withDefault(10)
  ),
  url: Config.Redacted("DATABASE_URL").pipe(
    // Without either, the error still names DATABASE_URL.
    Config.orElse((missing) =>
      Config.Redacted("NETLIFY_DB_URL").pipe(
        Config.orElse(() => Config.fail(missing.cause))
      )
    )
  ),
});

/**
 * What the Deploy Preview build reads to reset its database branch
 * (`reset-preview-main.ts`): the Netlify deploy context (CONTEXT, set in
 * builds only) and the branch's URL. NETLIFY_DB_URL alone, never DATABASE_URL,
 * which may point elsewhere.
 */
export const PreviewBuildEnv = Config.all({
  context: Config.String("CONTEXT"),
  databaseUrl: Config.Redacted("NETLIFY_DB_URL"),
});

/**
 * Whether the dev tools (Dev sign-in as a seeded User) answer, in a bundle
 * built for `netlifyContext`: in a Deploy Preview, whose database holds the
 * seed alone (ADR 0006), or when NODE_ENV is `development`, which `vp dev`
 * sets. Off when it is unset.
 */
export const devToolsIn = (netlifyContext: string | undefined) =>
  netlifyContext === "deploy-preview"
    ? Config.succeed(true)
    : Config.String("NODE_ENV").pipe(
        Config.map((nodeEnv) => nodeEnv === "development"),
        Config.withDefault(false)
      );

export const DevTools = devToolsIn(globalThis.__NETLIFY_CONTEXT__);

/**
 * Every environment variable the server reads. Nothing else in the server
 * reads the environment: code that needs a value takes it from `Env`, or from
 * the part of it above that it needs.
 */
export const Env = Config.all({
  appUrl: AppUrl,
  database: DatabaseEnv,
  devTools: DevTools,
});

export type EnvValues = Config.Success<typeof Env>;

/**
 * Reads `Env` from `process.env`, so a host fails at startup rather than on the
 * first request. Throws naming the first variable that is missing or invalid.
 */
export const assertEnv = (): void => {
  const exit = Effect.runSyncExit(Env);

  if (Exit.isSuccess(exit)) {
    return;
  }

  const [failure] = exit.cause.reasons;

  const detail =
    failure?._tag === "Fail" ? failure.error.cause.message : String(exit.cause);

  throw new Error(`Invalid server environment: ${detail}`);
};
