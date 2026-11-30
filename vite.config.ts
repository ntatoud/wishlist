import type { OxlintConfig, OxlintOverride } from "oxlint";
import { defineConfig } from "vite-plus";

import { presets as serverPresets } from "./apps/server/oxlint.config.ts";
import { presets as webPresets } from "./apps/web/oxlint.config.ts";
import fmt from "./oxfmt.config.ts";
import lint from "./oxlint.config.ts";

// `vp lint` only reads the root config, so the presets a workspace's own
// oxlint.config.ts adds are folded in here as overrides scoped to that workspace.
const scopeTo = (dir: string, presets: OxlintConfig[]): OxlintOverride[] =>
  presets.flatMap(({ jsPlugins, overrides = [], plugins, rules }) => [
    { files: [`${dir}/**`], jsPlugins, plugins, rules },
    ...overrides.map((override) => ({
      ...override,
      files: override.files.map((pattern) => `${dir}/${pattern}`),
    })),
  ]);

// Lint and format rules live in oxlint.config.ts and oxfmt.config.ts (Ultracite).
export default defineConfig({
  fmt,
  lint: {
    ...lint,
    overrides: [
      ...(lint.overrides ?? []),
      ...scopeTo("apps/web", webPresets),
      ...scopeTo("apps/server", serverPresets),
      ...scopeTo("packages/effect-kysely", serverPresets),
      ...scopeTo("packages/contracts", serverPresets),
      ...scopeTo("packages/effect-query", serverPresets),
      ...scopeTo("packages/ui-state", serverPresets),
      ...scopeTo("packages/oxlint-plugin", serverPresets),
    ],
  },
  run: {
    cache: true,
  },
});
