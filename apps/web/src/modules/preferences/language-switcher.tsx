import { useRouter } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";
import { isLocale, locales } from "@wishlist/i18n/runtime";
import type { Locale } from "@wishlist/i18n/runtime";
import { usePreference } from "@wishlist/ui/preferences";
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

/**
 * Saves the Language chosen, without loading the page again: `PreferencesProvider` renders the app in it, and the
 * router runs `head` again for the title.
 */
export const LanguageSwitcher = () => {
  const { language } = usePreferences();
  const { value } = usePreference(language);
  const router = useRouter();

  return (
    <SegmentedControl
      aria-label={m.language_label()}
      onValueChange={(next) => {
        if (isLocale(next) && next !== value && language.set(next)) {
          document.documentElement.lang = next;
          void router.invalidate();
        }
      }}
      value={value}
    >
      {locales.map((locale) => (
        <SegmentedControlItem key={locale} lang={locale} value={locale}>
          {NAMES[locale]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
};
