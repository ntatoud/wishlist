import { Config, Effect, Exit, Schema } from "effect";

const PositiveInt = Schema.Int.check(Schema.isGreaterThan(0));

/**
 * Every environment variable the server reads. Nothing else in the server
 * reads the environment: code that needs a value takes it from `Env`.
 */
export const Env = Config.all({
  database: Config.all({
    maxConnections: Config.schema(PositiveInt, "DATABASE_MAX_CONNECTIONS").pipe(
      Config.withDefault(10)
    ),
    url: Config.Redacted("DATABASE_URL"),
  }),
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
