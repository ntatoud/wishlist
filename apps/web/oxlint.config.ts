import { defineConfig } from "oxlint";
import react from "ultracite/oxlint/react";
import tanstack from "ultracite/oxlint/tanstack";
import tanstackJsPlugins from "ultracite/oxlint/tanstack/js-plugins";

import root from "../../oxlint.config.ts";

// Presets this workspace adds on top of the root config. The root vite.config.ts
// also scopes them to apps/web so `vp lint` from the repo root applies them.
export const presets = [react, tanstack, tanstackJsPlugins];

// Oxlint lints each file with its nearest config alone, so this extends the
// root config and repeats the properties that extends doesn't carry over.
export default defineConfig({
  env: root.env,
  extends: [root, ...presets],
  ignorePatterns: root.ignorePatterns,
  settings: root.settings,
});
