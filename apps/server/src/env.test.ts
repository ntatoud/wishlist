import { assert, describe, it } from "@effect/vitest";
import { ConfigProvider, Effect, Redacted } from "effect";

import { databaseUrlIn, devToolsIn } from "#/env.ts";

const databaseUrlFrom = (
  previewDatabaseUrl: string | undefined,
  env: Record<string, string>
) =>
  databaseUrlIn(previewDatabaseUrl).pipe(
    Effect.map(Redacted.value),
    Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env)))
  );

describe("the database URL", () => {
  it.effect("is DATABASE_URL", () =>
    Effect.gen(function* takesDatabaseUrl() {
      const url = yield* databaseUrlFrom(undefined, {
        DATABASE_URL: "postgres://own",
      });

      assert.strictEqual(url, "postgres://own");
    })
  );

  it.effect("is the baked branch in a Deploy Preview, over DATABASE_URL", () =>
    Effect.gen(function* takesPreviewBranch() {
      const url = yield* databaseUrlFrom("postgres://preview", {
        DATABASE_URL: "postgres://production",
      });

      assert.strictEqual(url, "postgres://preview");
    })
  );

  it.effect("names DATABASE_URL when it is unset", () =>
    Effect.gen(function* namesDatabaseUrl() {
      const error = yield* Effect.flip(databaseUrlFrom(undefined, {}));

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
