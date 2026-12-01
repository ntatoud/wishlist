import { defineConfig } from "@inlang/paraglide-js";

// Read by the compile script and by the Vite plugin of apps/web alike.
export default defineConfig({
  // The Language Preference of apps/web owns this cookie; Paraglide only reads it.
  cookieName: "language",
  // The CLI emits them by default and the Vite plugin does not: both have to, for the type check.
  emitTsDeclarations: true,
  outputStructure: "message-modules",
  // `custom-link`: the Language a shared link carries, defined by apps/web
  // (`src/modules/preferences/link-language.ts`).
  strategy: ["cookie", "custom-link", "preferredLanguage", "baseLocale"],
});
