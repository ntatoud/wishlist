import { pixelBasedPreset } from "react-email";
import type { TailwindConfig } from "react-email";

/**
 * The light theme of `@zenvie/brand` for `<Tailwind>`, its colors in hex:
 * email clients read neither CSS variables nor `oklch()`. Keep it in step
 * with `theme.css` by hand. The pixel preset swaps `rem` for `px`, which
 * some clients size wrongly.
 */
export const emailTheme: TailwindConfig = {
  presets: [pixelBasedPreset],
  theme: {
    extend: {
      colors: {
        background: "#fbfaf6",
        border: "#e4e3ec",
        card: "#ffffff",
        foreground: "#10142a",
        muted: "#6c7184",
        primary: "#213bdb",
        "primary-foreground": "#fdfcf8",
      },
      // Inter where the reader has it; clients load no web font reliably.
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
};
