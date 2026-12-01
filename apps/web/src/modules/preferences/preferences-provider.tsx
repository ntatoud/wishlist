import { Fragment, createContext, use, useState } from "react";
import type { ReactNode } from "react";

import { getLocale } from "@wishlist/i18n/runtime";
import { Preferences, usePreference } from "@wishlist/ui/preferences";

import { createColorSchemePreference } from "#/modules/preferences/color-scheme-preference.ts";
import { createLanguagePreference } from "#/modules/preferences/language-preference.ts";

const createAppPreferences = (cookie: string | null) => ({
  colorScheme: createColorSchemePreference(cookie),
  language: createLanguagePreference(getLocale()),
});

type AppPreferences = ReturnType<typeof createAppPreferences>;

const PreferencesContext = createContext<AppPreferences | null>(null);

/**
 * The Preferences of the app, kept in cookies so the server renders them too, and put on their `data-*` attributes.
 * Created once per render of the app: on the server, each request has its own, read from its `cookie` header.
 */
export const PreferencesProvider = ({
  children,
  cookie = null,
}: {
  readonly children: ReactNode;
  readonly cookie?: string | null;
}) => {
  // Never set again, so no setter: ui-sdk's way to keep a request's Preferences its own.
  // oxlint-disable-next-line react/hook-use-state -- see above
  const [preferences] = useState(() => createAppPreferences(cookie));
  const { value: language } = usePreference(preferences.language);

  return (
    <PreferencesContext value={preferences}>
      <Preferences preferences={Object.values(preferences)}>
        {/* Messages are read at render time, and React Compiler memoizes what renders them: a new Language
            mounts the app again, so every message reads it, without loading the page. */}
        <Fragment key={language}>{children}</Fragment>
      </Preferences>
    </PreferencesContext>
  );
};

export const usePreferences = (): AppPreferences => {
  const preferences = use(PreferencesContext);

  if (preferences === null) {
    throw new Error("usePreferences is used outside a PreferencesProvider.");
  }

  return preferences;
};
