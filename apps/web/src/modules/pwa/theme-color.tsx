import { useRouteContext } from "@tanstack/react-router";

import { usePreference } from "@wishlist/ui/preferences";

import { usePreferences } from "#/modules/preferences/preferences-provider.tsx";
import {
  BACKGROUND_COLOR,
  CHRISTMAS_BACKGROUND_COLOR,
} from "#/modules/pwa/web-app-manifest.ts";

/**
 * The title bar's color, the page background of the Color scheme chosen, or of the device's under System, in the
 * Christmas theme while its Feature flag is on. React puts these tags in `<head>`.
 */
export const ThemeColor = () => {
  const { colorScheme } = usePreferences();
  const { value } = usePreference(colorScheme);

  const isChristmas = useRouteContext({
    from: "__root__",
    select: (context) => context.featureFlags?.["christmas-theme"],
  });

  const background = isChristmas
    ? CHRISTMAS_BACKGROUND_COLOR
    : BACKGROUND_COLOR;

  if (value !== "system") {
    return <meta content={background[value]} name="theme-color" />;
  }

  return (
    <>
      <meta
        content={background.light}
        media="(prefers-color-scheme: light)"
        name="theme-color"
      />
      <meta
        content={background.dark}
        media="(prefers-color-scheme: dark)"
        name="theme-color"
      />
    </>
  );
};
