import {
  createColorScheme,
  createCookieStorage,
} from "@wishlist/ui/preferences";

/**
 * The Color scheme: System, Light or Dark, on `<html>` as `data-color-scheme`, which `@wishlist/ui/globals.css` maps
 * to the theme. Kept in a cookie: on the server, `cookie` is the request's `Cookie` header, so it renders the choice.
 *
 * A seasonal theme would be a Preference of its own (`data-theme`), whose palette pairs a light and a dark value with
 * `light-dark()` like `@wishlist/brand/theme.css`: it then works in either scheme.
 */
export const createColorSchemePreference = (cookie: string | null) =>
  createColorScheme({
    global: true,
    storage: createCookieStorage("color-scheme", { cookie }),
  });

export type ColorSchemePreference = ReturnType<
  typeof createColorSchemePreference
>;
