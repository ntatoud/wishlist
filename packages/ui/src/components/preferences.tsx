// Preferences: a choice from a list, saved between visits (a cookie, which the server reads too), and put on a
// `data-*` attribute. ui-sdk's, unchanged.
export {
  colorSchemeOf,
  createColorScheme,
  createCookieStorage,
  createPreference,
} from "@ui-sdk/core";

export type { ColorSchemeValue } from "@ui-sdk/core";

export { Preferences, usePreference } from "@ui-sdk/react/preferences";
