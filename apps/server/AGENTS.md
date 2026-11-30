# apps/server

Effect 4 `HttpApi` app. It has no listener of its own: `apps/web` mounts `handler` on `/api/$`, so `vp dev` from the repo root serves it on `:3000/api`.

## Layout

The folders are layers of one dependency direction: `domain` ← `api` ← `handlers` ← `app.ts` ← `handler.ts`, with `repositories` (on `database`) under `handlers`.

- `src/domain/`: `Schema` classes shared by contract and handlers.
- `src/api/`: the contract, one `HttpApiGroup` per file, merged in `api.ts`. Exported as `@wishlist/server/api` so clients derive a typed `HttpApiClient` from it, so it imports only `domain` and `effect`, never handlers or services.
- `src/handlers/`: one `HttpApiBuilder.group` per group, returned as a `Layer`.
- `src/repositories/`: one `Context.Service` per table, with a static `layer` that queries it through `db` and `executor`. Handlers use them, never `db` directly.
- `src/app.ts`: wires handler layers, OpenAPI (`/api/openapi.json`) and Scalar docs (`/api/docs`) into `AppLayer`.
- `src/handler.ts`: turns `AppLayer` into the web handler, exported as `@wishlist/server/handler`, and provides it the `Database` layer.
- `src/database/`: Postgres client (`database.ts`), migrations, and the Kysely `db` typed by the generated `db.gen.ts`. Config comes from `src/config.ts` (`DATABASE_URL`).

## Database

- Build queries with `db` (`src/database/db.ts`) and run them with `executor` from `@wishlist/effect-kysely/kysely`, never Kysely's own `.execute()`: the executor runs them on the `SqlClient`, so they join the fiber's transaction and fail with a `SqlError`.
- Columns are snake_case in SQL and camelCase in TypeScript; the client and Kysely's `CamelCasePlugin` translate both ways.
- New table: add `src/database/migrations/<NNNN>-<name>.ts` exporting an Effect, register it in `src/database/migrations.ts` under `<NNNN>_<name>` (listed by hand: the server is bundled into the web app, so the files are not read at runtime), then `vpr db:gen` and commit `db.gen.ts`.
- Migrations run when `Database` is built, so on the server's first request. `vpr db:migrate` runs them by hand.

## Adding an endpoint

1. Schemas in `src/domain/`.
2. Endpoint on a group in `src/api/` (new group: `.add` it in `api.ts`). Paths are relative; `/api` is the `Api` prefix.
3. Implementation in the matching `src/handlers/` group, with `Effect.fn("Group.endpoint")` so it gets a span.
4. New handler layer: `Layer.provide` it to `ApiRoutes` in `app.ts`, and its repository layer too.
5. Test in `tests/` through `HttpRouter.toWebHandler(AppLayer.pipe(Layer.provide(TestDatabase)), { disableLogger: true })` with plain `Request`s, as `tests/placeholders.test.ts` does. `TestDatabase` (`tests/test-database.ts`) is a fresh PGlite with every migration applied: no Postgres needed.

## Conventions

- Relative imports carry the `.ts` extension.
- `effect/http` and `effect/http-api` are unstable in Effect 4; `tsconfig.json` allows them. Import from those subpaths, not `@effect/platform`.
- Lint adds the `@effect/tsgo` strict preset (`oxlint.config.ts`); its rules only run through the patched toolchain the root `prepare` script installs, or `effect-tsgo vp check`.
