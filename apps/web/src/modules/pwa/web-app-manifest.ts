import { m } from "@wishlist/i18n/messages";
import { getLocale } from "@wishlist/i18n/runtime";

/**
 * The page background of the light and dark themes (`--background` of
 * `@wishlist/brand/theme.css`, in sRGB): the browser paints them before any
 * CSS loads, on the splash screen and in the title bar.
 */
export const BACKGROUND_COLOR = { dark: "#0c0e1c", light: "#fbfaf6" } as const;

/** The page background of the Christmas theme, for the title bar while its Feature flag is on. */
export const CHRISTMAS_BACKGROUND_COLOR = {
  dark: "#05170f",
  light: "#fcf8f0",
} as const;

/**
 * The web app manifest, in the Language of the request. An installed app on
 * Android paints its splash screen and navigation bar with its colors, read at
 * install and again only when Chrome updates the app: so they never follow the
 * Color scheme chosen in the app, only the device's, through
 * `user_preferences` where Chrome supports it (light elsewhere). In the
 * Christmas theme while its Feature flag is on, icons included: an app
 * installed meanwhile keeps them until Chrome updates it.
 */
export const webAppManifest = ({
  christmas,
}: {
  readonly christmas: boolean;
}) => {
  const background = christmas ? CHRISTMAS_BACKGROUND_COLOR : BACKGROUND_COLOR;
  const icon = christmas ? "icon-christmas" : "icon";

  return {
    background_color: background.light,
    description: m.app_description(),
    dir: "ltr",
    display: "standalone",
    icons: [
      { sizes: "any", src: `/icons/${icon}.svg`, type: "image/svg+xml" },
      { sizes: "192x192", src: `/icons/${icon}-192.png`, type: "image/png" },
      { sizes: "512x512", src: `/icons/${icon}-512.png`, type: "image/png" },
      {
        purpose: "maskable",
        sizes: "512x512",
        src: `/icons/${icon}-maskable-512.png`,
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
    theme_color: background.light,
    user_preferences: {
      color_scheme_dark: {
        background_color: background.dark,
        theme_color: background.dark,
      },
    },
  };
};
