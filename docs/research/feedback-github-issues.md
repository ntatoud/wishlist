# Filing a GitHub issue from the server for feedback

Question: how can `apps/server` on Netlify create an issue in the public repo `ntatoud/zenvie` (ticket #212, map #208)? Facts below come from docs.github.com and docs.netlify.com, fetched 2026-12-02. Items marked "unverified" were not stated by a primary source.

## Recommendation

Use a **GitHub App** installed on `ntatoud/zenvie` only, with the single repository permission **Issues: Read and write** (Metadata read-only is implicit). The server signs a short JWT with the app's private key, trades it for a one-hour installation token, and calls `POST /repos/ntatoud/zenvie/issues`. Issues appear as authored by `<app-name>[bot]`, not by the maintainer's personal account.

A fine-grained PAT is the cheaper fallback (one secret, no signing code), but it acts as the maintainer, expires after at most 366 days unless a policy allows none, and must be rotated by hand. Pick the PAT only if the App's setup cost is judged too high for the first version.

## PAT vs App

|  | Fine-grained PAT | GitHub App installation token |
| --- | --- | --- |
| Author shown on the issue | The token's owner (the maintainer's account) | `<app>[bot]` |
| Scope | One resource owner, chosen repositories, per-permission (Issues write) | Installed on chosen repositories, per-permission; a token can be narrowed further with `repositories` and `permissions` in the exchange request |
| Lifetime | Chosen at creation: 1 to 366 days, default 30, or none if no policy forbids it. GitHub also removes tokens unused for a year | Installation token expires after 1 hour; the JWT used to get it lives at most 10 minutes; the private key itself does not expire (unverified) |
| Rotation | Manual: create a new token, update Netlify, delete the old one. No rotation procedure documented | Tokens renew themselves in code; rotating the private key is a manual step (unverified here) |
| Secrets for Netlify | 1 token | App ID (or client ID), installation ID, private key (PEM) |
| Rate limit budget | Shared with the owner's 5,000 requests/hour across all their tokens and apps | Own budget, 5,000/hour minimum, independent of the maintainer's |
| Tied to a person | Yes: becomes inactive if the user loses access | No |
| Code | One `Authorization` header | RS256 JWT, one extra HTTP call per hour (Octokit can do it and renews tokens) |

Sources:

- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app
- https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-json-web-token-jwt-for-a-github-app
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api

## Exact permissions

- PAT: resource owner `ntatoud`, "Only select repositories" = `zenvie`, repository permission **Issues: Read and write**. Fine-grained tokens always read public repos. The separate organization permission `issue_types` is not needed for a user-owned repo (unverified; the repo owner is a `User`).
- App: repository permission **Issues: Read and write**, installed on `ntatoud/zenvie` only. Webhooks off. At exchange time pass `{"repositories":["zenvie"],"permissions":{"issues":"write"}}` so a leaked token is as narrow as possible.

The create-issue page says "Any user with pull access to a repository can create an issue" and does not list token or app permission names; "Issues: write" is the standard mapping (unverified on that page). Source: https://docs.github.com/en/rest/issues/issues?apiVersion=2022-11-28#create-an-issue

## The REST call

1. (App only) Sign a JWT with RS256: `iat` = now minus 60 s (clock drift), `exp` at most 10 minutes ahead, `iss` = client ID (or app ID).
2. (App only) `POST https://api.github.com/app/installations/{installation_id}/access_tokens` with `Authorization: Bearer <jwt>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`, and an optional body narrowing `repositories` and `permissions`. The response carries `token` and `expires_at` (1 hour). Cache it in memory and renew shortly before expiry; a function instance may be cold, so tolerate a fresh exchange per invocation.
3. Create the issue:

```
POST https://api.github.com/repos/ntatoud/zenvie/issues
Authorization: Bearer <token>
Accept: application/vnd.github+json
X-GitHub-Api-Version: 2022-11-28
User-Agent: zenvie-server

{ "title": "...", "body": "...", "labels": ["feedback"], "type": "Bug" }
```

Body fields: `title` (required), `body`, `labels`, `assignees`, `type`, `milestone`. Statuses: 201 created, 400, 403 (permission or rate limit), 404 (no access), 410 (issues disabled), 422 (validation failed, or "spammed"), 503.

## Labels and issue types

- `labels` and `type` are applied in the create call itself. The docs say only users with **push access** can set them; otherwise they are **silently dropped** (no error). Whether an app with Issues write counts as having push access is not stated, so the implementation must check on a real call that the label and type show up, and not trust a 201 alone.
- Labels should already exist in the repo (existing: `bug`, `enhancement`, `question`; there is no `feedback` label yet, so create one or reuse an existing one). What happens with an unknown label name is unverified.
- Issue types work on user-owned repos as well as organization ones; default types exist on every account, and up to 25 can be defined. The types page mentions no API, but the create-issue endpoint accepts `type` by name. Source: https://docs.github.com/en/issues/tracking-your-work-with-issues/configuring-issues/managing-issue-types-in-an-organization
- The `gh issue view` output for this repo already shows an `issue-type` field, so types are available on `ntatoud/zenvie`.

## Rate limits

- Primary: installation token 5,000 requests/hour minimum (a PAT shares its owner's 5,000). One feedback issue costs one request (plus one token exchange per hour for an App), so this is irrelevant at our scale.
- Secondary, the one that matters: content creation about 80 requests/minute and 500/hour; a `POST` costs 5 points of a 900 points/minute budget; at most 100 concurrent requests. The create-issue endpoint is called out as notification-triggering and may be secondary-limited when content is created too quickly. On a 403 or 429: honour `retry-after` if present; else if `x-ratelimit-remaining` is 0 wait until `x-ratelimit-reset`; else wait at least a minute and back off exponentially. Persisting against a limit can get the integration banned.
- Our own limit must be tighter than GitHub's: rate limit feedback per user and globally in the server, so a script cannot flood the public issue tracker.

Source: https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api

## Identity and privacy on a public repo

Everything in the issue (title, body, author) is public and indexed. Options:

1. **Bot author, no user data in the body (default):** the app is the author; the body holds only what the user typed. No account id, email, name or username. The user cannot be replied to; acceptable for a first version.
2. **Opt-in contact:** add the user's handle or email only if they tick a box saying it will be public. Never add it automatically.
3. **Server-side reference only:** store `{issue number, user id}` in our own database (not in the issue) so the maintainer can look the author up privately.
4. **Strip metadata:** no session ids, IPs, user agent, or internal URLs containing ids unless the user sees them in the form. Treat the body as untrusted markdown: GitHub renders it, and `@mentions` notify people, so neutralise `@name` (backticks or a zero-width character) and consider a fixed template with the text in a quoted block.
5. A PAT shows the maintainer's own account as the author of every issue, which is the main privacy argument for the App.

## Secrets Netlify must hold

- App route: `GITHUB_APP_ID` (or client ID), `GITHUB_APP_INSTALLATION_ID`, `GITHUB_APP_PRIVATE_KEY` (PEM; newlines are awkward in env vars, so store it base64 or with `\n` escapes and decode). Netlify allows keys up to 255 and values up to 5,000 characters; a PEM (about 1.7 KB) fits. Function variables also fall under AWS Lambda's 4 KB total for environment variables (Netlify's page points to AWS for this; the figure is AWS's), so watch the total next to the existing variables.
- PAT route: one `GITHUB_FEEDBACK_TOKEN`.
- Mark each "Contains secret values" (Secrets Controller) and limit the scope to **Functions** (scope limiting needs a Pro or Enterprise plan; otherwise a variable applies to all scopes). Set values per deploy context in the UI.
- Read them in `apps/server/src/env.ts` with `Config.Redacted(...)`, like `DATABASE_URL`.

Sources: https://docs.netlify.com/build/environment-variables/overview/ and https://docs.netlify.com/environment-variables/get-started/

## Preview and local behaviour

A Deploy Preview must not file into the real triage list, and previews run pull-request code.

- Set the GitHub secrets only in the **Production** deploy context. A preview then has no credentials, and the feedback endpoint must degrade cleanly (log the would-be issue and return success, or return a clear "unavailable" error) instead of crashing. Netlify's "untrusted deploys" policy can also withhold sensitive variables from fork-based previews.
- A function cannot read `CONTEXT` at runtime (ADR 0005); the server reads the baked `globalThis.__NETLIFY_CONTEXT__` (`apps/server/src/env.ts`). Gate on it too: file a real issue only when it is `production`, whatever variables are present, so a variable set for every context never reaches a preview (the same reasoning as `databaseUrlIn`).
- Local and tests: no credentials, so the same log-only path; tests use a stubbed HTTP client. For a manual end-to-end check, use a throwaway private repo with its own credentials rather than `ntatoud/zenvie`. The target `owner/repo` should be config with no default outside production.

## Open points for the implementer

- Confirm on a first real call that `labels` and `type` stick for the app (they are silently dropped otherwise).
- Create the label the feedback flow uses.
- Choose App (recommended) or PAT.
