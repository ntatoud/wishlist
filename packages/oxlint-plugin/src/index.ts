import { definePlugin } from "vite-plus/lint/plugins";

import { moduleBoundaries } from "#/rules/module-boundaries.ts";

export default definePlugin({
  meta: { name: "wishlist" },
  rules: {
    "module-boundaries": moduleBoundaries,
  },
});
