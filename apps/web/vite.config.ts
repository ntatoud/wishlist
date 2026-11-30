import { existsSync } from "node:fs";

import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

import lint from "./oxlint.config.ts";

// The server reads its config (DATABASE_URL, ...) from process.env, which Vite
// does not fill from .env files. Variables already set win.
const rootEnv = new URL("../../.env", import.meta.url);

if (existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

export default defineConfig({
  lint,
  plugins: [
    // Console piping echoes a server error to the browser and back without
    // end, e.g. the "aborted" a cancelled /api request logs.
    devtools({ consolePiping: { enabled: false } }),
    tailwindcss(),
    tanstackStart(),
    viteReact({ compiler: true }),
  ],
  resolve: { tsconfigPaths: true },
});
