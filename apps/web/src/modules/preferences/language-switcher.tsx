import { m } from "@wishlist/i18n/messages";
import { getLocale, isLocale, locales } from "@wishlist/i18n/runtime";
import type { Locale } from "@wishlist/i18n/runtime";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@wishlist/ui/segmented-control";

import { usePreferences } from "#/modules/preferences/preferences-provider.tsx";

// Each Language is named in itself, whatever the Language of the page: it is how people find their own.
const NAMES = { en: "English", fr: "Français" } as const satisfies Record<
  Locale,
  string
>;

/** Saves the Language chosen, then loads the page again, which renders in it from the server on. */
export const LanguageSwitcher = () => {
  const { language } = usePreferences();

  return (
    <SegmentedControl
      aria-label={m.language_label()}
      onValueChange={(next) => {
        if (isLocale(next) && next !== getLocale() && language.set(next)) {
          window.location.reload();
        }
      }}
      value={getLocale()}
    >
      {locales.map((locale) => (
        <SegmentedControlItem key={locale} lang={locale} value={locale}>
          {NAMES[locale]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
};
