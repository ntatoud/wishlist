# Netlify hosts the app, on Netlify Database (Neon), a branch per Deploy Preview

Superseded for the database by ADR 0007: Netlify still hosts the app, and the parts below on Netlify Database and `NETLIFY_DB_URL` no longer hold.

`apps/web` deploys to Netlify through `@netlify/vite-plugin-tanstack-start`, which turns the TanStack Start server into one Netlify function. Its Postgres is Netlify Database, which Neon runs: production has the main database, and each Deploy Preview gets its own branch of it, copied from production when the preview is first built. Netlify sets `NETLIFY_DB_URL` to that branch, and the server takes it when `DATABASE_URL` is unset, so a preview needs no variable of its own.

## Considered Options

- A Neon project of our own, branched per pull request by a GitHub Action that hands the URL to a Netlify deploy it triggers: Neon has no Netlify integration, so Netlify's own Deploy Previews would have to be turned off and replaced by that workflow, plus a second one to delete the branches.
- One shared database for every preview: a migration on a branch would reach every other preview.

## Consequences

- The site's Package directory is `apps/web` (where `netlify.toml` lives) and its Base directory the repository root, so Netlify installs the pnpm workspace and reads the function from `apps/web/.netlify/v1`.
- The server still runs its migrations on its first request (`PgMigrator`, which locks its table; superseded by ADR 0014): Netlify Database's own migrations (`netlify/database/migrations`) stay unused.
- A Netlify function sees neither `DEPLOY_PRIME_URL` nor `CONTEXT`, yet auth needs the origin the browser reaches (`APP_URL`). The Netlify build bakes the deploy's URL into the bundle (`globalThis.__NETLIFY_DEPLOY_URL__`, `apps/web/vite.config.ts`): the site's main URL in production, the preview's or branch's URL elsewhere. A set `APP_URL` still wins, so it must not be set for every deploy context.
- The plugin only loads when `NETLIFY` is set, so `vp dev` and the tests keep their own Postgres and never emulate Netlify.
- A preview branch holds a copy of production data, which its build swaps for the seed (ADR 0006).
