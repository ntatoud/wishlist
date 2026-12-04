import { defineConfig } from "vite-plus";

import lint from "./oxlint.config.ts";

export default defineConfig({
  lint,
  run: {
    // Uncached: they act on the database, which the cache cannot see.
    tasks: {
      "db:gen": {
        cache: false,
        command: "kysely-codegen --env-file ../../.env",
        dependsOn: ["db:migrate"],
      },
      "db:migrate": {
        cache: false,
        command:
          "node --env-file-if-exists=../../.env src/modules/database/lib/migrate-main.ts",
      },
      "db:seed": {
        cache: false,
        command: "node --env-file-if-exists=../../.env src/seed-main.ts",
        // The seed imports the auth module, which words emails with the
        // generated catalog.
        dependsOn: ["@zenvie/i18n#compile"],
      },
    },
  },
  test: {
    // Builds the empty, migrated and seeded databases once; each suite loads a copy.
    globalSetup: ["src/modules/testing/global-setup.ts"],
    // A suite's first request still loads its PGlite database and builds the
    // app, about 1.5s on a laptop; a slow CI runner can take longer than
    // Vitest's 5s default, and its 10s for a hook, where it often runs.
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
