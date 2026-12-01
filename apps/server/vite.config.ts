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
      "db:seed": {
        cache: false,
        command: "node --env-file-if-exists=../../.env src/seed-main.ts",
      },
      "db:migrate": {
        cache: false,
        command:
          "node --env-file-if-exists=../../.env src/modules/database/lib/migrate-main.ts",
      },
    },
  },
  test: {
    // A suite's first request builds its in-memory PGlite database, runs the
    // migrations and hashes a password; on a CI runner shared with the browser
    // tests that takes longer than Vitest's 5s default, and its 10s for a
    // hook, where a suite's first request often runs.
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
