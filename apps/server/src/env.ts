import { Config, Effect, Exit, Schema } from "effect";

const PositiveInt = Schema.Int.check(Schema.isGreaterThan(0));

/**
 * The origin the browser reaches the app on. yielded checks the Origin of auth
 * requests against it, and its cookies are Secure unless it is loopback HTTP.
 */
export const AppUrl = Config.URL("APP_URL");

/** The Postgres the server stores its data in. */
export const DatabaseEnv = Config.all({
  maxConnections: Config.schema(PositiveInt, "DATABASE_MAX_CONNECTIONS").pipe(
    Config.withDefault(10)
  ),
  url: Config.Redacted("DATABASE_URL"),
});

/**
 * Whether the dev tools (Dev sign-in as a seeded User) answer: only when
 * NODE_ENV is `development`, which `vp dev` sets. Off when it is unset.
 */
export const DevTools = Config.String("NODE_ENV").pipe(
  Config.map((nodeEnv) => nodeEnv === "development"),
  Config.withDefault(false)
);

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
