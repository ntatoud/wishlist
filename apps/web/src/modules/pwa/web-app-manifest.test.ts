import { existsSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

import { webAppManifest } from "#/modules/pwa/web-app-manifest.ts";

const manifest = webAppManifest();

describe(webAppManifest, () => {
  it("lists only icons that public/ serves", () => {
    const missing = manifest.icons.filter(
      ({ src }) =>
        !existsSync(new URL(`../../../public${src}`, import.meta.url))
    );

    expect(missing).toStrictEqual([]);
  });

  it("has the 192 and 512 pixel icons browsers require to install the app, and a maskable one", () => {
    const sizes = manifest.icons.map(({ sizes: size }) => size);

    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons).toContainEqual(
      expect.objectContaining({ purpose: "maskable" })
    );
  });
});
