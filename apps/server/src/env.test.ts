import { assert, describe, it } from "@effect/vitest";
import { ConfigProvider, Effect, Redacted } from "effect";

import { DatabaseEnv, devToolsIn } from "#/env.ts";

const databaseUrlFrom = (env: Record<string, string>) =>
  DatabaseEnv.pipe(
    Effect.map(({ url }) => Redacted.value(url)),
    Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env)))
  );

describe("the database URL", () => {
  it.effect("takes DATABASE_URL over NETLIFY_DB_URL", () =>
    Effect.gen(function* prefersDatabaseUrl() {
      const url = yield* databaseUrlFrom({
        DATABASE_URL: "postgres://own",
        NETLIFY_DB_URL: "postgres://netlify",
      });

      assert.strictEqual(url, "postgres://own");
    })
  );

  it.effect("takes NETLIFY_DB_URL when DATABASE_URL is unset", () =>
    Effect.gen(function* fallsBackToNetlify() {
      const url = yield* databaseUrlFrom({
        NETLIFY_DB_URL: "postgres://netlify",
      });

      assert.strictEqual(url, "postgres://netlify");
    })
  );

  it.effect("names DATABASE_URL when neither is set", () =>
    Effect.gen(function* namesDatabaseUrl() {
      const error = yield* Effect.flip(databaseUrlFrom({}));

      assert.include(error.message, "DATABASE_URL");
    })
  );
});

const devToolsFrom = (
  netlifyContext: string | undefined,
  env: Record<string, string>
) =>
  devToolsIn(netlifyContext).pipe(
    Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env)))
  );

describe("the dev tools", () => {
  it.effect("answer in development", () =>
    Effect.gen(function* inDevelopment() {
      assert.isTrue(
        yield* devToolsFrom(undefined, { NODE_ENV: "development" })
      );
      assert.isFalse(yield* devToolsFrom(undefined, {}));
    })
  );

  it.effect("answer in a Deploy Preview, not in production", () =>
    Effect.gen(function* inDeployPreview() {
      assert.isTrue(
        yield* devToolsFrom("deploy-preview", { NODE_ENV: "production" })
      );
      assert.isFalse(
        yield* devToolsFrom("production", { NODE_ENV: "production" })
      );
    })
  );
});
