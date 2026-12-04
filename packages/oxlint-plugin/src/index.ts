import { definePlugin } from "vite-plus/lint/plugins";

import { moduleBoundaries } from "#/rules/module-boundaries.ts";

export default definePlugin({
  meta: { name: "zenvie" },
  rules: {
    "module-boundaries": moduleBoundaries,
  },
});
