# apps/server

Effect 4 `HttpApi` app. It has no listener of its own: `apps/web` mounts its handler on `/api/$`.

## Modules

Every feature is a module in `src/modules/<name>/`, and its `index.ts` is its only interface: code outside the module imports `#/modules/<name>/index.ts`, never a file inside it (the `zenvie/module-boundaries` lint rule enforces it). The contract lives apart, in `packages/contracts`, since the web app imports it too; it imports only browser-safe code.

```
src/modules/<name>/
  index.ts           <Name>Module, the Layer of its endpoints
  lib/               hidden: only the module's own files import it
    service.ts         the service, a Context.Service holding the module's queries (no repository)
    handlers.ts        thin handlers that call the service
  index.test.ts      tests through the endpoints
```

To add one, copy `src/modules/wishlists`:

1. In `packages/contracts/src/<name>/`: the schemas and the `HttpApiGroup`, `.add`ed in `packages/contracts/src/api.ts`. An error an endpoint declares is a `Schema.TaggedStruct` with its status set on the endpoint (ADR 0002). Paths are relative; `/api` is the `Api` prefix. An endpoint only a signed-in User reaches adds `.middleware(Authenticated)` and declares exactly one Permission with `.annotate(RequiredPermission, "<resource>:<action>")` (ADR 0003; a test fails without it); its handler then gets `CurrentUser`. A new Permission goes in `packages/contracts/src/auth/permissions.ts`.
2. `lib/service.ts`: the service and its queries. A `SqlError` is a defect (`Effect.orDie`) unless the contract declares an error for it; decode rows with `SqlSchema`. Keep the queries in the service while it only runs them. Once it holds logic of its own (a transaction, a rule checked before a write, a call to another module), move the queries to `lib/queries.ts`.
3. `lib/handlers.ts`: one handler per endpoint, calling the service. An endpoint of a feature behind a Feature flag declares `FeatureOff` with status 404 and its handler starts with `FeatureFlags.requireOn` (ADR 0008).
4. `index.ts`: export `<Name>Module`, the handlers with the service's Layer provided, and add it to `ApiRoutes` in `src/app.ts`.
5. `index.test.ts`: through `lazyWebHandler(() => HttpRouter.toWebHandler(AppLayer.pipe(Layer.provide([TestDatabase, TestEnv, TestEmails])), { disableLogger: true }))` with plain `Request`s. `toWebHandler` alone builds its PGlite database as soon as the describe block is collected, so every block of a file boots at once and its first test can time out. Test the module at its endpoints, never its `lib/`. `AppLayer` needs `Emails`: `TestEmails` drops each email, `recordedEmails()` keeps them for a test to read.

## Database

- Build queries with `db` and run them with `executor` from `@zenvie/effect-kysely/kysely`, never Kysely's own `.execute()`: the executor joins the fiber's transaction and fails with a `SqlError`.
- New table: add `src/modules/database/lib/migrations/<NNNN>-<name>.ts`, register it by hand in `src/modules/database/lib/migrations.ts` (the server is bundled into the web app, so the folder is not read at runtime), then `vpr db:gen` and commit `db.gen.ts`.
- A transaction that locks rows takes them in the order of the paths it can race (ADR 0010's lock order for Audiences). A diff that takes a lock, or changes the order of two, adds a race test (`*.race.test.ts`, ADR 0013): PGlite runs one connection, so no other test sees a deadlock. Run one with `RACE_DATABASE_URL` set to a Postgres server (`compose.yaml`'s locally).
- The server never migrates: `vpr dev`, the production build and the Deploy Preview build do, before the server runs (ADR 0014). A migration ships before the code that needs it, so the code still live must keep working on the new schema. `pnpm db:seed` (`src/seed.ts`) creates the dev Users, which the sign-in page offers in one click in development, and their data; Deploy Previews start from it too (ADR 0006).

## Conventions

- `src/env.ts` is the only place that reads an environment variable: a new one goes in `Env`, and code takes it from there, never `process.env` or its own `Config`.
- Import through the `#/` subpath import, with its `.ts` extension, or another package's exports.
- `effect/http` and `effect/http-api` are unstable in Effect 4; import from those subpaths, not `@effect/platform`.
- The `@effect/tsgo` lint rules only run through the patched toolchain the root `prepare` script installs, or `effect-tsgo vp check`.
