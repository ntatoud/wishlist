# apps/server

Effect 4 `HttpApi` app. It has no listener of its own: `apps/web` mounts `handler` on `/api/$`, so `vp dev` from the repo root serves it on `:3000/api`.

## Layout

Every feature is a module in `src/modules/<name>/`, contract included: no `domain`, `api` or `handlers` layer across features.

```
src/modules/<name>/
  <name>-api.ts      contract: its HttpApiGroup
  <entity>.ts        contract: the Schema classes of its payloads and responses
  index.ts           <Name>Module, the Layer of its endpoints: the module's interface to the server
  lib/               hidden: nothing outside the module imports it
    <name>.ts          the service, a Context.Service holding the module's queries (no repository)
    <name>-handlers.ts thin handlers that call the service
  <name>.test.ts     tests through the endpoints
```

- The contract files (`<name>-api.ts`, `<entity>.ts`) import only `effect`: the web app imports them through `src/api.ts`, so they must not pull in server code.
- `src/api.ts`: the `Api`, every module's group merged. Exported as `@wishlist/server/api` so clients derive a typed `HttpApiClient` from it.
- `src/app.ts`: wires every `<Name>Module`, OpenAPI (`/api/openapi.json`) and Scalar docs (`/api/docs`) into `AppLayer`.
- `src/handler.ts`: turns `AppLayer` into the web handler, exported as `@wishlist/server/handler`, and provides it the `Database` layer.
- `src/database/`: Postgres client (`database.ts`), migrations, and the Kysely `db` typed by the generated `db.gen.ts`. Config comes from `src/config.ts` (`DATABASE_URL`).
- `src/modules/system`: `/health`, which touches no database. `src/modules/testing`: `TestDatabase`, a fresh PGlite with every migration applied.

## Database

- Build queries with `db` (`src/database/db.ts`) and run them with `executor` from `@wishlist/effect-kysely/kysely`, never Kysely's own `.execute()`: the executor runs them on the `SqlClient`, so they join the fiber's transaction and fail with a `SqlError`.
- Columns are snake_case in SQL and camelCase in TypeScript; the client and Kysely's `CamelCasePlugin` translate both ways.
- New table: add `src/database/migrations/<NNNN>-<name>.ts` exporting an Effect, register it in `src/database/migrations.ts` under `<NNNN>_<name>` (listed by hand: the server is bundled into the web app, so the files are not read at runtime), then `vpr db:gen` and commit `db.gen.ts`.
- Migrations run when `Database` is built, so on the server's first request. `vpr db:migrate` runs them by hand.

## Adding a module

Copy `src/modules/placeholders`:

1. `<entity>.ts` and `<name>-api.ts`: schemas and the `HttpApiGroup`. `.add` the group in `src/api.ts`. Paths are relative; `/api` is the `Api` prefix.
2. `lib/<name>.ts`: the service and its queries. A `SqlError` is a defect (`Effect.orDie`) unless the contract declares an error for it; decode rows with `SqlSchema`.
3. `lib/<name>-handlers.ts`: one handler per endpoint, calling the service.
4. `index.ts`: export `<Name>Module`, the handlers with the service's Layer provided. Add it to `ApiRoutes` in `app.ts`.
5. `<name>.test.ts`: through `HttpRouter.toWebHandler(AppLayer.pipe(Layer.provide(TestDatabase)), { disableLogger: true })` with plain `Request`s. Test the module at its interface, the endpoints, never its `lib/`.

## Conventions

- Relative imports carry the `.ts` extension.
- `effect/http` and `effect/http-api` are unstable in Effect 4; `tsconfig.json` allows them. Import from those subpaths, not `@effect/platform`.
- Lint adds the `@effect/tsgo` strict preset (`oxlint.config.ts`); its rules only run through the patched toolchain the root `prepare` script installs, or `effect-tsgo vp check`.
