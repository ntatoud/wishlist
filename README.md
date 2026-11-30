<img src="assets/icon.svg" width="64" height="64" alt="">

# wishlist

Vite+ monorepo (pnpm workspaces).

| Path | What |
| --- | --- |
| `apps/web` | TanStack Start + React 19 + Tailwind v4 app |
| `apps/server` | Effect `HttpApi` server, served by `apps/web` under `/api/*` |
| `packages/contracts` | The API contract (`HttpApi`), shared by server and web |
| `packages/oxlint-plugin` | Repo lint rules (`wishlist/module-boundaries`) |
| `packages/effect-kysely` | Kysely query builder run on Effect's `SqlClient` |

## Commands

```sh
vp install        # install dependencies
vpr dev           # start the web app through portless (see below)
vp check          # format check, lint (with Effect rules), type-aware lint
vpr typecheck     # tsrs type check in every workspace
vp run -r test    # tests in every workspace
vp run -r build   # build every workspace
vpr fix           # ultracite fix: format and autofix lint issues
```

## Local URL

`vpr dev` runs the web app through [portless](https://portless.sh), on `https://wishlist.localhost` (`https://<branch>.wishlist.localhost` in a git worktree, so worktrees run side by side). The app sets `APP_URL` to that URL, which auth checks the Origin of its requests against, so sign-in works whatever port the app gets. The first run starts the proxy and trusts its local certificate authority, which may ask for `sudo`.

`vp dev apps/web` skips portless and serves `http://localhost:3000`, the `APP_URL` of `.env.example`.

## Database

Postgres 18 in Docker (`compose.yaml`, on `127.0.0.1:54321`), reached through Effect SQL (`@effect/sql-pg`). Queries are built with Kysely and run by `executor` from `@wishlist/effect-kysely/kysely`, so they join the fiber's transaction and fail with a `SqlError`.

```sh
cp .env.example .env              # DATABASE_URL for the compose Postgres
vpr db:up                         # start Postgres (waits until it is healthy)
vpr db:migrate                    # run pending migrations
vpr db:gen                        # migrate, then regenerate the schema types (db.gen.ts)
vpr db:down                       # stop Postgres (the data volume is kept)
```

The server runs pending migrations when it handles its first request. To add a table:

1. Add `apps/server/src/modules/database/lib/migrations/<NNNN>-<name>.ts`, exporting an Effect that builds the schema with `postgres().schema` and `executor`.
2. Register it in `apps/server/src/modules/database/lib/migrations.ts` under `<NNNN>_<name>` (listed by hand: the server is bundled into the web app, so the files are not read at runtime).
3. Run `vpr db:gen` and commit `db.gen.ts`.

Tests run on PGlite (Postgres in WebAssembly), so they need no server.

## Deploy

Netlify, on Netlify Database (Neon), with a database branch per Deploy Preview (ADR 0005). Every push to `main` deploys production; every pull request gets a Deploy Preview.

Setting up the site, once:

1. Netlify > Add new project > Import from GitHub > this repository. Netlify detects the monorepo: pick `apps/web`, so the Package directory is `apps/web` and the Base directory stays empty. Leave the build settings to `apps/web/netlify.toml`.
2. Data & Storage > Database > create the database (the `@netlify/database` dependency of `apps/web` also provisions it on the first deploy).
3. Deploy. No variable is needed: `NETLIFY_DB_URL` and the deploy's URL stand in for `DATABASE_URL` and `APP_URL`. Set `APP_URL` for the production context only, if ever: once set for every context, previews would reject their own sign-ins.

## Lint and format

Rules come from [Ultracite](https://ultracite.ai) (Oxlint + Oxfmt) and live outside `vite.config.ts`:

- `oxlint.config.ts`, `oxfmt.config.ts`: root config.
- `apps/web/oxlint.config.ts`: React and TanStack presets for the web app.
- `apps/server/oxlint.config.ts`: Effect presets (`@effect/tsgo`) for the server.

The root `vite.config.ts` imports them so `vp check`, `vp lint` and `vp fmt` use the same rules as `ultracite check`. `vp lint` only reads the root config, so a workspace's extra presets are folded in there as overrides scoped to that workspace: add new ones the same way.

## Effect language service

`@effect/tsgo` adds Effect diagnostics to the type checker, the editor and Oxlint. The root `prepare` script (run by `vp install`) patches `typescript`, `oxlint` and `tsrs` in `node_modules`, so plain `vp check` and the editor pick up the Effect rules. `effect-tsgo vp check` and `effect-tsgo tsrs` work without the patch; CI runs `vpr ready`, which uses them.
