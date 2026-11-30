# apps/server

Effect 4 `HttpApi` app. It has no listener of its own: `apps/web` mounts `handler` on `/api/$`, so `vp dev` from the repo root serves it under `/api` of the web app's URL.

## Layout

Every feature is a module in `src/modules/<name>/`, and its `index.ts` is its only interface: code outside the module imports `#/modules/<name>/index.ts`, never a file inside it; the `wishlist/module-boundaries` lint rule (`packages/oxlint-plugin`) enforces it, `modules/testing` aside, which may reach a `lib/`. Files inside a module are not prefixed with its name: the folder already says it. The contract lives apart, in `packages/contracts`, since the web app imports it too.

```
src/modules/<name>/
  index.ts           <Name>Module, the Layer of its endpoints
  lib/               hidden: only the module's own files import it
    service.ts         the service, a Context.Service holding the module's queries (no repository)
    handlers.ts        thin handlers that call the service
  index.test.ts      tests through the endpoints
```

- `packages/contracts` (`@wishlist/contracts`): one folder per feature (`placeholders/placeholder.ts` for schemas, `placeholders/api.ts` for the `HttpApiGroup`), merged into the `Api` in `src/api.ts`. It imports only `effect` and `@yielded/auth`, whose contracts are browser-safe: `auth/auth.ts` holds yielded's `AuthApi`, added to the `Api` after its `/api` prefix since its `basePath` already holds it. The handlers implement it; the web app derives its `HttpApiClient` from it.
- `src/env.ts`: `Env`, every environment variable the server reads, and the only place that reads one. A new variable goes there; code takes it from `Env`, never `process.env` or its own `Config`. It stays inside the server: `handler.ts` calls `assertEnv` when it loads, and `apps/web` loads the handler as its dev server starts, so a missing or invalid variable stops the server. The web app declares its own env if it needs one.
- `src/app.ts`: wires every `<Name>Module`, OpenAPI (`/api/openapi.json`) and Scalar docs (`/api/docs`) into `AppLayer`.
- `src/handler.ts`: turns `AppLayer` into the web handler, exported as `@wishlist/server/handler`, and provides it the `Database` layer.
- `src/modules/database`: the database, a module like the others. Its `index.ts` gives `Database` (Postgres at `DATABASE_URL`, migrated), `db` (the Kysely query builder), `migrate` and `nameTransforms`; its client, migration list and generated `db.gen.ts` stay in its `lib/`.
- `src/modules/auth`: Users and their Sessions, through yielded (ADR 0001). Its `index.ts` gives `AuthModule` (yielded's `session` group, with its password Sign-in, and our `auth` group, Sign-up and Dev sign-in, all under `/api/auth`) and `withAuth`, which `app.ts` puts around the Api routes so every handler gets the Session cookie and the Auth service. It owns `users` and yielded's `auth_` tables. It also gives `AuthenticatedLive`, which `app.ts` provides: the server side of `Authenticated` (`@wishlist/contracts/auth/authenticated`), the HttpApi middleware a group or endpoint adds with `.middleware(Authenticated)` so only a signed-in User reaches it. Without a Session it answers 401 `SignedOut`; with one, its handlers get `CurrentUser` (id, display name). `GET /api/auth/me` answers that User.
- `src/modules/system`: `/health`, which touches no database. `src/modules/testing`: `TestDatabase`, a fresh PGlite migrated through `migrate`, and `TestEnv`, the `Env` of the tests (`APP_URL` on loopback HTTP); provide both to `AppLayer`. It also gives the requests of the web app: `browserHeaders` (Origin, CSRF), `signUpRequest`, and `cookiesOf`, the cookies of a response as a browser sends them back.

## Database

- Build queries with `db` (from `#/modules/database/index.ts`) and run them with `executor` from `@wishlist/effect-kysely/kysely`, never Kysely's own `.execute()`: the executor runs them on the `SqlClient`, so they join the fiber's transaction and fail with a `SqlError`.
- Columns are snake_case in SQL and camelCase in TypeScript; the client and Kysely's `CamelCasePlugin` translate both ways.
- New table: add `src/modules/database/lib/migrations/<NNNN>-<name>.ts` exporting an Effect, register it in `src/modules/database/lib/migrations.ts` under `<NNNN>_<name>` (listed by hand: the server is bundled into the web app, so the files are not read at runtime), then `vpr db:gen` and commit `db.gen.ts`.
- Migrations run when `Database` is built, so on the server's first request. `vpr db:migrate` runs them by hand.
- `pnpm db:seed` (`src/seed-main.ts`) creates the dev Users (`DEV_USERS` in `packages/contracts/src/auth/dev-sign-in.ts`, password `DEV_USER_PASSWORD` of the auth module) with `seedDevUsers` of the auth module, straight on the database: it runs yielded's registration as a trusted local caller, without a request, and keeps the Users already there. In development (`NODE_ENV=development`, set by `vp dev`), `POST /api/auth/dev-sign-in` signs in as one of them by email; elsewhere it answers 404. The sign-in and sign-up pages show a button per dev User when `import.meta.env.DEV`.

## Adding a module

Copy `src/modules/placeholders`:

1. In `packages/contracts/src/<name>/`: the schemas and the `HttpApiGroup`. An error an endpoint declares is a `Schema.TaggedStruct`, its status set on the endpoint, not a `Schema.TaggedError` class (ADR 0002). `.add` the group in `packages/contracts/src/api.ts`. Paths are relative; `/api` is the `Api` prefix.
2. `lib/service.ts`: the service and its queries. A `SqlError` is a defect (`Effect.orDie`) unless the contract declares an error for it; decode rows with `SqlSchema`. Keep the queries in `service.ts` while the service only runs them: a separate `queries.ts` would leave `service.ts` passing calls through, a repository by another name. Split them once the service holds logic of its own (several queries in one transaction, a rule checked before a write, a call to another module): `lib/queries.ts` then holds the queries, each decoded with `SqlSchema`, and `lib/service.ts` the rules that call them. Both stay in `lib/`, so the module's interface does not change.
3. `lib/handlers.ts`: one handler per endpoint, calling the service.
4. `index.ts`: export `<Name>Module`, the handlers with the service's Layer provided. Add it to `ApiRoutes` in `app.ts`.
5. `index.test.ts`: through `HttpRouter.toWebHandler(AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])), { disableLogger: true })` with plain `Request`s. Test the module at its interface, the endpoints, never its `lib/`.

## Conventions

- Import through the `#/` subpath import (`package.json` `imports`, e.g. `#/modules/database/index.ts`) or another package's exports, never a relative path: lint refuses `./` and `../` in `src/`. `#/` imports carry the `.ts` extension.
- `effect/http` and `effect/http-api` are unstable in Effect 4; `tsconfig.json` allows them. Import from those subpaths, not `@effect/platform`.
- Lint adds the `@effect/tsgo` strict preset (`oxlint.config.ts`); its rules only run through the patched toolchain the root `prepare` script installs, or `effect-tsgo vp check`.
