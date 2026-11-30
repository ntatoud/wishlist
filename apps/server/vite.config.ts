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
    },
  },
});
