# Neon hosts the database, with a branch per Deploy Preview made by its build

Netlify Database (ADR 0005) made a branch for every Deploy Preview and never removed one, and its credits cost more than the app's use called for. Production now runs on a Neon project of our own (`neon.ts`, linked by `neon init`), and Netlify keeps hosting the app: production reads `DATABASE_URL`, set on the site for the production context alone, to the pooled (`-pooler`) URL.

A Deploy Preview's build (`apps/web/scripts/build-deploy-preview.sh`) makes its database itself, with the Neon CLI: a branch `preview/pr-<REVIEW_ID>` of production, then the reset and seed of ADR 0006, then the app's build. A Netlify function sees no variable a build sets, so the build bakes the branch's URL into the bundle (`globalThis.__NETLIFY_PREVIEW_DATABASE_URL__`, `apps/web/vite.config.ts`), as it already does the deploy's URL and context.

## Considered Options

- A GitHub Action that makes the branch and triggers a Netlify deploy with its URL (rejected in ADR 0005): Netlify's own Deploy Previews would have to be turned off.
- Setting the branch's URL as a Netlify variable from the build: Netlify applies a changed variable on the next deploy, so nothing says the deploy being built would see it.
- Schema-only branches, which copy no production row: Neon caps how many root branches a project has, and the seed already replaces the copied rows.

## Consequences

- `NEON_API_KEY`, set on the site for Deploy Previews, is a key of this Neon project alone; `NEON_PROJECT_ID` is in `apps/web/netlify.toml`.
- The baked URL wins over `DATABASE_URL` (`databaseUrlIn`, `apps/server/src/env.ts`): a `DATABASE_URL` set for every context never points a preview at production. It is a secret in the server bundle of a preview, which Netlify does not serve; its branch holds the seed alone.
- Closing a PR, merged or not, deletes its branch (`.github/workflows/delete-neon-preview-branch.yml`), which needs `NEON_API_KEY` as a GitHub secret too. The workflow also runs hourly and deletes every `preview/pr-*` branch whose PR is not open: a build still queued when its PR closes makes the branch again, and GitHub does not always send `closed`.
- A branch expires 7 days after its preview's last build, which pushes the date back each time. A preview idle for longer loses its database until its next build, which makes a new branch and seeds it.
- Branch deploys get no branch and no `DATABASE_URL`: the site only builds `main`.
- Locally, `.env` keeps the Postgres of `compose.yaml`; `neon env pull --file .env.neon` writes Neon's URLs to a file of their own.
