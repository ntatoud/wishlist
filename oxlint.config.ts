import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import shadcn from "ultracite/oxlint/shadcn";
import vitest from "ultracite/oxlint/vitest";

const jsPlugins = selectJsPlugins(["react-doctor"]);

export default defineConfig({
  env: core.env,
  extends: [core, vitest, jsPlugins, shadcn, antiSlop],
  ignorePatterns: core.ignorePatterns,
  jsPlugins: [...jsPlugins.jsPlugins, ...shadcn.jsPlugins],
  options: { typeAware: true, typeCheck: true },
  overrides: [
    {
      // Workspace code imports through its `#/` subpath import (package.json
      // `imports`) or another package's exports, never a relative path.
      files: ["apps/*/src/**", "packages/*/src/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: ["./*", "../*"],
                message:
                  "Use the #/ subpath import (package.json `imports`), not a relative path.",
              },
            ],
          },
        ],
      },
    },
  ],
  settings: jsPluginSettings,
});
