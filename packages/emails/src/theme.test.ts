import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vite-plus/test";

import { emailColors } from "#/theme.ts";

const themeCss = readFileSync(
  fileURLToPath(import.meta.resolve("@zenvie/brand/theme.css")),
  "utf-8"
);

/** The light `oklch()` of `--<name>` in the default theme, the first block of `theme.css`. */
const lightOklch = (name: string) => {
  const match = new RegExp(
    String.raw`--${name}:\s*light-dark\(\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)`,
    "u"
  ).exec(themeCss);

  const [, lightness, chroma, hue] = match ?? [];

  if (lightness === undefined || chroma === undefined || hue === undefined) {
    throw new Error(`No light oklch() for --${name} in theme.css`);
  }

  return [Number(lightness), Number(chroma), Number(hue)] as const;
};

const toSrgbByte = (linear: number) => {
  const srgb =
    linear > 0.0031308 ? 1.055 * linear ** (1 / 2.4) - 0.055 : 12.92 * linear;

  return Math.max(0, Math.min(255, Math.round(srgb * 255)));
};

/** `oklch(l c h)` as `#rrggbb`, by the OKLab matrices of CSS Color 4. */
const oklchToHex = ([lightness, chroma, hue]: readonly [
  number,
  number,
  number,
]) => {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];

  return `#${rgb.map((channel) => toSrgbByte(channel).toString(16).padStart(2, "0")).join("")}`;
};

describe("the email colors", () => {
  it.each(Object.entries(emailColors))(
    "%s is the light color of @zenvie/brand",
    (name, hex) => {
      expect(hex).toBe(oklchToHex(lightOklch(name)));
    }
  );
});
