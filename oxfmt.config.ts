import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  sortImports: {
    ...ultracite.sortImports,
    customGroups: [
      { groupName: "workspace", elementNamePattern: ["@wishlist/**"] },
    ],
    groups: [
      "builtin",
      "external",
      "workspace",
      ["internal", "subpath"],
      ["parent", "sibling", "index"],
      ["style", "side_effect_style"],
      "side_effect",
      "unknown",
    ],
  },
});
