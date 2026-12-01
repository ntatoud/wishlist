import { existsSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

import {
  BACKGROUND_COLOR,
  CHRISTMAS_BACKGROUND_COLOR,
  webAppManifest,
} from "#/modules/pwa/web-app-manifest.ts";

const THEMES = [
  { background: BACKGROUND_COLOR, christmas: false, name: "the app's" },
  {
    background: CHRISTMAS_BACKGROUND_COLOR,
    christmas: true,
    name: "the Christmas",
  },
] as const;

describe.each(THEMES)(
  "the manifest in $name theme",
  ({ background, christmas }) => {
    const manifest = webAppManifest({ christmas });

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

    it("is the same whatever the Color scheme, with the dark colors for a dark device", () => {
      expect(manifest).toMatchObject({
        background_color: background.light,
        theme_color: background.light,
        user_preferences: {
          color_scheme_dark: {
            background_color: background.dark,
            theme_color: background.dark,
          },
        },
      });
    });
  }
);

describe("the Christmas manifest", () => {
  it("draws the Christmas icons", () => {
    const icons = webAppManifest({ christmas: true }).icons.map(
      ({ src }) => src
    );

    expect(
      icons.filter((src) => !src.includes("icon-christmas"))
    ).toStrictEqual([]);
  });
});
