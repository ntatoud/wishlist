# Translations are compiled by Paraglide, and contracts carry message keys, not text

Amended for emails by ADR 0015: the server words the emails it sends with the catalog.

The app speaks English (the base locale) and French. Every user-facing string lives in one catalog, `packages/i18n`, compiled by Paraglide JS into typed message functions: a missing key or a wrong parameter fails the type check, and each locale ships only its own messages. The schemas in `packages/contracts` keep their checks but name a catalog key and its parameters (`validation_email_too_long`, `{ max }`) instead of an English sentence; `resolveMessage` of `packages/i18n` words it in the active locale. Only `packages/contracts` and the server stay text-free: the server fails with tagged structs (ADR 0002) that the web app turns into messages. `packages/ui` and `packages/form` call the catalog like the app does, for the words they say on their own (a Close button, a password toggle) and to word a check's key.

## Considered Options

- i18next / react-i18next: the most common choice, but runtime JSON with keys typed through declaration merging, and the whole catalog in the bundle.
- The web app wrapping each contract schema with translated messages: the rule and its message would drift apart, and every app would repeat the wrapping.
- `packages/contracts` importing the i18n runtime: the server would then carry display text it never shows.
- `packages/ui` and `packages/form` taking their words from the app, through a prop on each component or a provider at the root: a layer of context, or of props threaded from `form` down to `ui`, in place of a module Paraglide already builds statically and resolves per request.

## Consequences

- The Language is a ui-sdk Preference kept in the `language` cookie, and only the Preference writes it: Paraglide's cookie strategy is pointed at that cookie and never set (`setLocale` is not called), then falls back to `Accept-Language`, then English. `paraglideMiddleware` (`apps/web/src/server.ts`) runs each request in its Language, so the server render, `<html lang>` and hydration agree. A switch sets the Preference and mounts the app again in the new Language (`PreferencesProvider`), without a reload.
- `vp check` fails when a message exists in one catalog and not the other (`packages/i18n/src/catalog-complete.ts`, a type), and a test when the two fill other placeholders; the runtime fallback to English is only a safety net.
- `schemaFormOptions` keeps a check's key as the issue's message and its `messageParams` as `params`: a standard schema issue has no room for them, and `resolveMessage` words both at render time. `packages/i18n` imports the keys' types from `packages/contracts`, never the reverse.
- The catalog compiles on `vp install` (root `prepare`) and, in development, through the Vite plugin of `apps/web`, both configured by `project.inlang/paraglide.config.js`; the output is generated, not committed.
- Tests run in English, the base locale, which Paraglide falls back to without a `language` cookie, and keep querying by English accessible names.
- Dates and prices go through the `Intl` helpers of `packages/i18n` (`formatDateTime`, `formatPrice`) in the active locale, never through hand-built strings.
