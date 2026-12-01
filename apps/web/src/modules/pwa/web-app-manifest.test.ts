import { existsSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

import {
  BACKGROUND_COLOR,
  webAppManifest,
} from "#/modules/pwa/web-app-manifest.ts";

const requestWith = (headers: Record<string, string> = {}) =>
  new Request("https://zenvie.test/manifest.webmanifest", { headers });

const manifest = webAppManifest(requestWith());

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

  it.each([
    ["Dark", { cookie: "color-scheme=dark" }, BACKGROUND_COLOR.dark],
    [
      "Light, on a dark device",
      {
        cookie: "color-scheme=light",
        "sec-ch-prefers-color-scheme": "dark",
      },
      BACKGROUND_COLOR.light,
    ],
    [
      "System, on a dark device",
      { "sec-ch-prefers-color-scheme": "dark" },
      BACKGROUND_COLOR.dark,
    ],
    [
      "System, on a light device",
      { "sec-ch-prefers-color-scheme": "light" },
      BACKGROUND_COLOR.light,
    ],
    ["System, on an unknown device", {}, BACKGROUND_COLOR.light],
  ])(
    "paints the installed app's bars in the colors of %s",
    (_, headers, color) => {
      expect(webAppManifest(requestWith(headers))).toMatchObject({
        background_color: color,
        theme_color: color,
      });
    }
  );
});
