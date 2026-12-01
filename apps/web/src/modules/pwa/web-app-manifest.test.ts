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

const manifestFor = (
  christmas: boolean,
  headers: Record<string, string> = {}
) =>
  webAppManifest({
    christmas,
    request: new Request("https://zenvie.test/manifest.webmanifest", {
      headers,
    }),
  });

describe.each(THEMES)(
  "the manifest in $name theme",
  ({ background, christmas }) => {
    const manifest = manifestFor(christmas);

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
      ["a dark device", { "sec-ch-prefers-color-scheme": "dark" }, "dark"],
      ["a light device", { "sec-ch-prefers-color-scheme": "light" }, "light"],
      ["an unknown device", {}, "light"],
      [
        "a light device with the Dark Color scheme",
        { cookie: "color-scheme=dark", "sec-ch-prefers-color-scheme": "light" },
        "light",
      ],
    ] as const)(
      "paints the installed app's bars for %s",
      (_, headers, scheme) => {
        expect(manifestFor(christmas, headers)).toMatchObject({
          background_color: background[scheme],
          theme_color: background[scheme],
          user_preferences: {
            color_scheme_dark: {
              background_color: background.dark,
              theme_color: background.dark,
            },
          },
        });
      }
    );
  }
);

describe("the Christmas manifest", () => {
  it("draws the Christmas icons", () => {
    const icons = manifestFor(true).icons.map(({ src }) => src);

    expect(
      icons.filter((src) => !src.includes("icon-christmas"))
    ).toStrictEqual([]);
  });
});
