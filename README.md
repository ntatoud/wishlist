<img src="assets/icon.svg" width="64" height="64" alt="">

# Zenvie

Vite+ monorepo (pnpm workspaces).

| Path | What |
| --- | --- |
| `apps/web` | TanStack Start + React 19 + Tailwind v4 app |
| `apps/server` | Effect `HttpApi` server, served by `apps/web` under `/api/*` |
| `packages/contracts` | The API contract (`HttpApi`), shared by server and web |
| `packages/oxlint-plugin` | Repo lint rules (`zenvie/module-boundaries`) |
| `packages/effect-kysely` | Kysely query builder run on Effect's `SqlClient` |

## Commands

```sh
vp install        # install dependencies
vpr dev           # migrate the database, then start the web app through portless (see below)
vp check          # format check, lint (with Effect rules), type-aware lint
vpr typecheck     # tsrs type check in every workspace
vp run -r test    # tests in every workspace
vp run -r build   # build every workspace
vpr fix           # ultracite fix: format and autofix lint issues
```

## Local URL

`vpr dev` runs the web app through [portless](https://portless.sh), on `https://zenvie.localhost` (`https://<branch>.zenvie.localhost` in a git worktree, so worktrees run side by side). The app sets `APP_URL` to that URL, which auth checks the Origin of its requests against, so sign-in works whatever port the app gets. The first run starts the proxy and trusts its local certificate authority, which may ask for `sudo`.

`vp dev apps/web` skips portless and serves `http://localhost:3000`, the `APP_URL` of `.env.example`.

`vpr services:up` puts Mailpit's inbox on `https://mailpit.zenvie.localhost`, shared by every worktree. The app sends its emails over SMTP to `127.0.0.1:1025`, from `Zenvie <noreply@zenvie.localhost>`: `SMTP_URL` and `EMAIL_FROM` default to them outside Netlify. Production requires both and does not start without them; a Deploy Preview reads neither and only logs each email, so it never emails a real address. `vpr @zenvie/emails#dev` previews the emails on `https://emails.zenvie.localhost`; `vpr dev` does not start it.

## Database

Postgres 18 in Docker (`compose.yaml`, on `127.0.0.1:54321`, next to Mailpit), reached through Effect SQL (`@effect/sql-pg`). Queries are built with Kysely and run by `executor` from `@zenvie/effect-kysely/kysely`, so they join the fiber's transaction and fail with a `SqlError`.

```sh
cp .env.example .env              # DATABASE_URL for the compose Postgres
vpr services:up                   # start Postgres and Mailpit through portless (waits until both are healthy)
vpr db:migrate                    # run pending migrations
vpr db:gen                        # migrate, then regenerate the schema types (db.gen.ts)
vpr services:down                 # stop Postgres and Mailpit (the data volume is kept)
```

The server never migrates its database: `vpr dev` does before it starts, and the production build before it builds (ADR 0014). To add a table:

1. Add `apps/server/src/modules/database/lib/migrations/<NNNN>-<name>.ts`, exporting an Effect that builds the schema with `postgres().schema` and `executor`.
2. Register it in `apps/server/src/modules/database/lib/migrations.ts` under `<NNNN>_<name>` (listed by hand: the server is bundled into the web app, so the files are not read at runtime).
3. Run `vpr db:gen` and commit `db.gen.ts`.

Tests run on PGlite (Postgres in WebAssembly), so they need no server.

## Deploy

Netlify, on a Neon Postgres, with a branch per Deploy Preview (ADR 0005, ADR 0007). `neon env pull --file .env.neon` writes Neon's URLs without touching `.env`.

Production ships by hand: `node scripts/deploy-prod.ts` (the "Deploy prod" T3 Code script, which runs the copy on `origin/main`) tags `origin/main` as the next `vX.Y.Z` and fires the build. Before you confirm, Claude drafts the version's notes for users from the `feat` and `fix` commits, in English and French; you edit them, and they go up as its [GitHub Release](https://github.com/ntatoud/zenvie/releases), the public changelog. It needs the `netlify` and `gh` CLIs, logged in, and the `claude` CLI for the draft (without it, the draft lists the commit subjects).

## Lint and format

Rules come from [Ultracite](https://ultracite.ai) (Oxlint + Oxfmt) and live outside `vite.config.ts`:

- `oxlint.config.ts`, `oxfmt.config.ts`: root config.
- `apps/web/oxlint.config.ts`: React and TanStack presets for the web app.
- `apps/server/oxlint.config.ts`: Effect presets (`@effect/tsgo`) for the server.

The root `vite.config.ts` imports them so `vp check`, `vp lint` and `vp fmt` use the same rules as `ultracite check`. `vp lint` only reads the root config, so a workspace's extra presets are folded in there as overrides scoped to that workspace: add new ones the same way.

## Effect language service

`@effect/tsgo` adds Effect diagnostics to the type checker, the editor and Oxlint. The root `prepare` script (run by `vp install`) patches `typescript`, `oxlint` and `tsrs` in `node_modules`, so plain `vp check` and the editor pick up the Effect rules. `effect-tsgo vp check` and `effect-tsgo tsrs` work without the patch; CI runs `vpr ready`, which uses them.
