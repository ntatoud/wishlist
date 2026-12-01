import { m } from "@wishlist/i18n/messages";
import { getLocale } from "@wishlist/i18n/runtime";
import { colorSchemeOf } from "@wishlist/ui/preferences";

import { createColorSchemePreference } from "#/modules/preferences/color-scheme-preference.ts";

/**
 * The page background of the light and dark themes (`--background` of
 * `@wishlist/brand/theme.css`, in sRGB): the browser paints them before any
 * CSS loads, on the splash screen and in the title bar.
 */
export const BACKGROUND_COLOR = { dark: "#0a0a0a", light: "#ffffff" } as const;

/**
 * The scheme a request shows: the Color scheme of its cookie, or under System
 * the device's, from the `Sec-CH-Prefers-Color-Scheme` hint (light without it).
 */
const shownColorScheme = (request: Request) => {
  const { value } = createColorSchemePreference(
    request.headers.get("cookie")
  ).get();

  if (value !== "system") {
    return value;
  }

  return colorSchemeOf(request.headers.get("sec-ch-prefers-color-scheme")) ===
    "dark"
    ? "dark"
    : "light";
};

/**
 * The web app manifest, in the Language and color scheme of the request. An
 * installed app on Android paints its splash screen and navigation bar with
 * these colors, not the page's, and reads them again only when Chrome updates
 * it.
 */
export const webAppManifest = (request: Request) => {
  const color = BACKGROUND_COLOR[shownColorScheme(request)];

  return {
    background_color: color,
    description: m.app_description(),
    dir: "ltr",
    display: "standalone",
    icons: [
      { sizes: "any", src: "/icons/icon.svg", type: "image/svg+xml" },
      { sizes: "192x192", src: "/icons/icon-192.png", type: "image/png" },
      { sizes: "512x512", src: "/icons/icon-512.png", type: "image/png" },
      {
        purpose: "maskable",
        sizes: "512x512",
        src: "/icons/icon-maskable-512.png",
        type: "image/png",
      },
    ],
    // The app's identity: installs stay one app whatever `start_url` becomes.
    id: "/",
    lang: getLocale(),
    name: m.common_app_name(),
    scope: "/",
    short_name: m.common_app_name(),
    start_url: "/",
    theme_color: color,
  };
};
