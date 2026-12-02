# Cookies, storage and consent

Resolves ntatoud/zenvie#209 (map: #208). Researched 2026-12-02 against the code at `3a94b2e`, `@yielded/auth` 0.1.0-beta.49, `@ui-sdk/core` 0.1.0-beta.23 and `@inlang/paraglide-js` 3.2.2.

## Verdict

No consent banner. Every cookie and storage entry Zenvie writes either keeps a choice the User made (language, color scheme) or authenticates the User, and CNIL lists both as exempt from consent. There is no analytics, advertising, embed or third-party script in the code. The recommended minimum is a short section in the privacy policy that names these items and their purposes (CNIL asks for it as good practice; the law does not require it for exempt tracers). A banner would only become necessary if a non-exempt tracer is added later (analytics beyond the CNIL audience-measurement exemption, ads, third-party embeds).

## What the app writes

| Item | Kind | When | Purpose | Lifetime | Exempt? |
| --- | --- | --- | --- | --- | --- |
| `language` | Cookie, first party, JS-written (`path=/`, `samesite=lax`, `Secure` on HTTPS) | Only when the User picks a Language; the server never sets it | Keeps the Language Preference, read by Paraglide and by the server render | 1 year (ui-sdk default `max-age=31536e3`) | Yes: user-interface customization, "choix de la langue" (LD 2020-091 para 49). Stores only a locale code. |
| `color-scheme` | Cookie, same attributes | Only when the User picks a scheme | Keeps the Color scheme Preference so the server renders it without a flash | 1 year | Yes: "choix de ... la présentation d'un service" (same para). |
| `__Host-effect-auth-session` | Cookie, `HttpOnly`, `Secure`, `SameSite=Lax`, `path=/`, no domain | After sign-in or sign-up | The Session | `maxAge` is the Session expiry (yielded defaults: 7 days idle, 30 days absolute, per `apps/server/src/modules/auth/lib/auth.ts`) | Yes: authentication (paras 48-49). |
| Other yielded slots: `session-cache`, `pending-proof`, `registration`, `request-binding`, `session-step-up` (same prefix and flags) | Cookies, `HttpOnly` | yielded defines six credential slots. The app uses password sign-in only and no session cache service is configured in the repo, so most should never be sent; not checked against a live response | Authentication flow state and request binding | Per yielded | Yes if sent: authentication and its security (para 49: "y compris ceux visant à assurer la sécurité du mécanisme d'authentification"). |
| `wishlist-offline-1`, `wishlist-assets-1` | Cache Storage, filled by the service worker `/sw.js` | After the service worker installs (first visit, no choice involved) | The offline page and the build's hashed static files | Until the version constant changes; assets capped at 200 | Holds no identifier, only the app's own public files; `sw.js` states it never caches a page or an `/api` response. See open points. |

Not present, checked by grep over `apps/web`, `apps/server` and `packages`: no `localStorage`, `sessionStorage` or `indexedDB`; no analytics, tag manager, error tracker, ad or social script; no third-party font host (fonts are `@fontsource` files bundled by the app); no iframe. The only `document.cookie` writer is ui-sdk's cookie storage.

Other points from the code:

- The server never sets a cookie on a plain visit. `paraglideMiddleware` only reads the cookie and adds `Vary: Cookie`; the Preference writes only on a change whose reason is not `restore` (`@ui-sdk/core` `preference.js`). A signed-out first visit therefore stores no cookie, only the service worker caches. Worth confirming once in a browser.
- The Paraglide strategy is `["cookie", "custom-link", "preferredLanguage", "baseLocale"]` (`packages/i18n/project.inlang/paraglide.config.js`): no `localStorage` strategy.
- `server.ts` appends `Accept-CH: Sec-CH-Prefers-Color-Scheme` to HTML responses so the manifest can take the device color scheme. It stores nothing; it asks the browser to send one header. See open points.
- `apps/web/netlify.toml` configures only build, publish and an `X-Robots-Tag` header. Nothing in the repo sets a Netlify cookie (no A/B split, Identity or edge function). Netlify's docs (edge functions API page) mention no cookie set by the platform itself on a plain site, but I found no statement either way: confirm with `curl -I` on production.
- The auth library is `@yielded/auth`, not Better Auth, so the ticket's "Better Auth" cookies do not exist.

## What the law says

- Article 82 of the loi Informatique et Libertés requires information and prior consent before storing or reading information on a terminal, except when the operation "a pour finalité exclusive de permettre ou faciliter la communication par voie électronique" or "est strictement nécessaire à la fourniture d'un service de communication en ligne à la demande expresse de l'utilisateur" (quoted in CNIL Délibération 2020-091, para 3).
- It applies to all tracers, not only HTTP cookies: the guidelines name the HTML5 "local storage" (para 13). The Cache Storage of a service worker is the same family of terminal storage, so it is treated here as in scope and given the same test.
- A tracer is exempt only if used exclusively for exempt purposes (paras 47-48). The CNIL example: an authentication cookie needs no consent, but reusing it for advertising does.
- CNIL's list of exempt tracers (para 49) includes authentication, "y compris ceux visant à assurer la sécurité du mécanisme d'authentification", and "les traceurs de personnalisation de l'interface utilisateur (par exemple, pour le choix de la langue ou de la présentation d'un service), lorsqu'une telle personnalisation constitue un élément intrinsèque et attendu du service".
- Information duty for exempt tracers: the Recommandation (art. 5, para 49) says article 82 "n'impose pas d'informer" about them, uses a language-preference cookie as its example (and says it is not personal data under the GDPR), and "recommande" a mention in the privacy policy for full transparency.
- Audience measurement can be exempt too, under strict conditions (paras 50-51 of the guidelines, and the Recommandation's 13-month limit). Zenvie has none, so this only guides the future.

## Open points

1. Service worker caches: the CNIL texts do not discuss service workers. The reading above (exempt: public static files, no personal data, no identifier, needed for the offline function the User installs the app for) is mine, not a CNIL statement. The risk is low either way, and the privacy policy line covers it.
2. `Accept-CH` is a read of a device signal, used only for the manifest colors. No CNIL guidance found; low risk. Mention it in the same section if the policy lists device signals.
3. Verify in a real browser, signed out then signed in, with the devtools Application tab and `Set-Cookie` headers, that the list above is complete (particularly the yielded slots and any Netlify header).
4. Re-run this check when adding analytics, error tracking, embeds or an auth provider that sets a cookie of its own.

## Sources

- CNIL, Délibération n° 2020-091 du 17 septembre 2020, lignes directrices (paras 3, 4, 13, 46-51): https://www.cnil.fr/sites/cnil/files/atoms/files/lignes_directrices_de_la_cnil_sur_les_cookies_et_autres_traceurs.pdf
- CNIL, Recommandation "cookies et autres traceurs" (art. 5, para 49 and following): https://www.cnil.fr/sites/cnil/files/atoms/files/recommandation-cookies-et-autres-traceurs.pdf
- CNIL, "Cookies et traceurs : que dit la loi ?": https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/que-dit-la-loi
- Code: `apps/web/src/modules/preferences/`, `apps/web/src/modules/pwa/service-worker/sw.js`, `apps/web/src/routes/sw[.]js.ts`, `apps/web/src/server.ts`, `apps/web/netlify.toml`, `apps/server/src/modules/auth/lib/auth.ts` and `http.ts`, `packages/i18n/project.inlang/paraglide.config.js`
- `@yielded/auth` 0.1.0-beta.49 `dist/http/auth-http.mjs` and `dist/http-operation/OperationHttpServerConfig.mjs` (cookie names, flags, slots); `@ui-sdk/core` 0.1.0-beta.23 `dist/foundation/storage/storage.js` (cookie attributes); `@inlang/paraglide-js` 3.2.2 `dist/compiler/server/middleware.js`.
