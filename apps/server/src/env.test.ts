import { assert, describe, it } from "@effect/vitest";
import { ConfigProvider, Effect, Option, Redacted } from "effect";

import { databaseUrlIn, devToolsIn, githubAppIn } from "#/env.ts";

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

const githubAppFrom = (
  netlifyContext: string | undefined,
  env: Record<string, string>
) =>
  githubAppIn(netlifyContext).pipe(
    Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env)))
  );

const GITHUB_APP_SECRETS = {
  GITHUB_APP_ID: "12",
  GITHUB_APP_INSTALLATION_ID: "34",
  GITHUB_APP_PRIVATE_KEY: Buffer.from("-----BEGIN PRIVATE KEY-----").toString(
    "base64"
  ),
};

describe("the GitHub App", () => {
  it.effect("is read in production, its private key decoded", () =>
    Effect.gen(function* inProduction() {
      const app = Option.getOrThrow(
        yield* githubAppFrom("production", GITHUB_APP_SECRETS)
      );

      assert.deepStrictEqual(
        [app.appId, app.installationId, Redacted.value(app.privateKey)],
        ["12", "34", "-----BEGIN PRIVATE KEY-----"]
      );
    })
  );

  it.effect("is none in a Deploy Preview or locally, even with secrets", () =>
    Effect.gen(function* elsewhere() {
      assert.isTrue(
        Option.isNone(
          yield* githubAppFrom("deploy-preview", GITHUB_APP_SECRETS)
        )
      );
      assert.isTrue(
        Option.isNone(yield* githubAppFrom(undefined, GITHUB_APP_SECRETS))
      );
    })
  );

  it.effect("names a secret production lacks", () =>
    Effect.gen(function* namesSecret() {
      const error = yield* Effect.flip(githubAppFrom("production", {}));

      assert.include(error.message, "GITHUB_APP_ID");
    })
  );
});
