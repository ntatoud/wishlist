# The server words its emails with the catalog

ADR 0004 keeps the server text-free: it fails with tagged structs, and the web app words them. An email has no web app to word it, so the server words it itself, with the Paraglide messages of `packages/i18n`, passing the Language of the request that caused it (`{ locale }`) rather than reading Paraglide's per-request state. The request's Language is resolved as the web app resolves a page's: the `language` cookie, then `Accept-Language`, then English (`requestLanguage` of the `emails` module).

## Considered Options

- Templates of the server's own, outside the catalog: a second place for the app's wording, which the catalog's completeness check (ADR 0004) would not cover.
- Running the API inside `paraglideMiddleware` and calling `getLocale()`: the Language would hang on async context surviving Effect's fibers, and the server would read it implicitly where a parameter says it.

## Consequences

- `apps/server` depends on `@zenvie/i18n`, for emails only. Its errors stay tagged structs, worded by the web app.
- An email is a react-email component in `packages/emails`, rendered by the server to HTML and plain text. Its words stay messages of the catalog: the component calls them with the `language` prop, never a string of its own.
- An email's messages are prefixed `email_` and, like any message, exist in English and French or fail `vp check`.
