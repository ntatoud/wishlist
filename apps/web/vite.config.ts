import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

import lint from "./oxlint.config.ts";

export default defineConfig({
  lint,
  plugins: [
    devtools(),
    tailwindcss(),
    tanstackStart(),
    viteReact({ compiler: true }),
  ],
  resolve: { tsconfigPaths: true },
});
