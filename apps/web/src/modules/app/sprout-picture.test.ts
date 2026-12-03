import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vite-plus/test";

import { BACKGROUNDS, sproutPicture } from "#/modules/app/sprout-picture.ts";

/**
 * SHA-256 of the picture of "user-1", from DiceBear 11.1.0 run apart from the app. The browser
 * test of `UserMark` checks the same value: the server and the browser draw the same picture.
 * A DiceBear upgrade or new backgrounds redraw every User and change it, on purpose.
 */
const USER_1_PICTURE_SHA256 =
  "21a6be1df371fd3145f9866a883fa1d2f7103a0bbce8ffec2cd600ccd173191e";

// OKLCH to sRGB hex, as CSS Color 4 defines it.
const oklchToHex = (lightness: number, chroma: number, hue: number): string => {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];

  return `#${linear
    .map((channel) => {
      const clamped = Math.min(1, Math.max(0, channel));

      const gamma =
        clamped <= 0.0031308
          ? 12.92 * clamped
          : 1.055 * clamped ** (1 / 2.4) - 0.055;

      return Math.round(gamma * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
};

describe(sproutPicture, () => {
  it("draws on the server the picture the browser draws", () => {
    const sha256 = createHash("sha256")
      .update(sproutPicture("user-1"))
      .digest("hex");

    expect(sha256).toBe(USER_1_PICTURE_SHA256);
  });

  it("takes its backgrounds from the theme's marks", async () => {
    const theme = await readFile(
      new URL("../../../../../packages/brand/src/theme.css", import.meta.url),
      "utf-8"
    );

    const marks = [1, 2, 3, 4].map((index) => {
      const match = new RegExp(
        `--mark-${index}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`,
        "u"
      ).exec(theme);

      return oklchToHex(
        Number(match?.[1]),
        Number(match?.[2]),
        Number(match?.[3])
      );
    });

    expect(BACKGROUNDS).toStrictEqual(marks);
  });
});
