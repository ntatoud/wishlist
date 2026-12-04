import { pixelBasedPreset } from "react-email";
import type { TailwindConfig } from "react-email";

/**
 * The light colors of `@zenvie/brand`, in hex: email clients read neither CSS
 * variables nor `oklch()`. Each has the name of its `theme.css` variable;
 * `theme.test.ts` fails when one drifts.
 */
export const emailColors = {
  background: "#fbfaf6",
  border: "#dee1ea",
  card: "#ffffff",
  foreground: "#10142a",
  "muted-foreground": "#5e6275",
  primary: "#213bdb",
  "primary-foreground": "#fdfcf8",
};

/**
 * The light theme of `@zenvie/brand` for `<Tailwind>`. The pixel preset swaps `rem` for `px`, which some clients size wrongly.
 */
export const emailTheme: TailwindConfig = {
  presets: [pixelBasedPreset],
  theme: {
    extend: {
      colors: emailColors,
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
