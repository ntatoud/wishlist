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
  jsPlugins: [
    ...jsPlugins.jsPlugins,
    ...shadcn.jsPlugins,
    "@wishlist/oxlint-plugin",
  ],
  options: { typeAware: true, typeCheck: true },
  rules: {
    // A false positive on Effect's documented API: it fires on the class
    // factories `Schema.TaggedError<Self>()(...)` and `Data.taggedEnum`'s
    // constructors, which are calls, not throws (as mattpocock/cookout does).
    "unicorn/throw-new-error": "off",
  },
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
    {
      // packages/ui and packages/form come from ntatoud/quack-starter and keep its
      // style (function declarations, arbitrary sizes in the theme's components,
      // React Compiler memoization), so they stay in sync with it.
      files: ["packages/ui/**", "packages/form/**"],
      rules: {
        "eslint/func-style": "off",
        "react-doctor/context-provider-value-from-unmemoized-local-literal":
          "off",
        "react-doctor/rerender-lazy-ref-init": "off",
        "shadcn/no-arbitrary-values": "off",
        "unicorn/consistent-function-scoping": "off",
      },
    },
    {
      // A test sizes the box it renders into with the numbers it asserts on.
      files: ["packages/ui/src/**/*.test.tsx"],
      rules: {
        "shadcn/no-inline-styles": "off",
      },
    },
    {
      // A server module of src/modules is used through its index.ts only.
      files: ["apps/server/src/**"],
      rules: { "wishlist/module-boundaries": "error" },
    },
  ],
  settings: jsPluginSettings,
});
