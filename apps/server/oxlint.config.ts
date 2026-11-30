import { recommended } from "@effect/tsgo/oxlint-presets";
import { defineConfig } from "oxlint";

import root from "../../oxlint.config.ts";

// Effect type-aware rules (plugin `effecttsgo`). They only run through the
// Effect-patched oxlint: the root `prepare` script patches node_modules, and
// `effect-tsgo vp check` works without the patch.
export const presets = [recommended];

export default defineConfig({
  env: root.env,
  extends: [root, ...presets],
  ignorePatterns: root.ignorePatterns,
  settings: root.settings,
});
