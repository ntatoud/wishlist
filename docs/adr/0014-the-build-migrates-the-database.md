# The build migrates the database, not the server's first request

The server ran its pending migrations on its first request (ADR 0005). On Netlify every cold start is a first request: after a few minutes idle, the next one opened a connection, took the migrations table's lock and read it before it answered, on top of waking the Neon compute. Opening the app again after a break held its first navigation for seconds.

## Decision

- **The server never migrates.** `Database` (`apps/server/src/modules/database/lib/client.ts`) is the pool alone: it connects on the first query and runs no migration.
- **What runs before the server migrates.** `MigratedDatabase` runs the migrations, for:
  - the production build, which runs `migrate-main.ts` before `vp build` (`apps/web/netlify.toml`): a failed migration fails the deploy, and nothing ships;
  - the Deploy Preview build, through `reset-preview-main.ts` (ADR 0006);
  - `vpr dev`, which runs `db:migrate` before it starts the dev server;
  - `db:seed`.

## Considered Options

- Keeping the migrations at startup and making them cheaper: they still need a round trip and a table lock on every cold start, for a schema that changes once in many deploys.
- Migrating in a GitHub Action on merge: production ships by hand (`scripts/deploy-prod.ts`), so the schema would run ahead of the code by days.

## Consequences

- A migration runs before the new code ships, while the deploy before it still serves requests: a migration must keep the code still live working (add a column before using it; drop one a deploy after the code stops reading it).
- The production build needs `DATABASE_URL`: it is set for the `builds` scope too.
- A server whose database refuses connections fails its queries with a `SqlError`, not with `DatabaseUnreachable` at startup; the scripts still fail with it.
