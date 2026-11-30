# Modules

Each folder here is a **deep module**: a lot of behaviour behind a small interface. Its public surface is its **entry points**, the files at the module root. Everything in a subfolder is private.

```
src/modules/
  <name>/
    index.ts      ← entry point (public): import this from outside
    client.ts     ← another entry point: a module may expose several
    lib/          ← implementation: private, files import each other freely
    tests/        ← tests and fixtures: private
```

In this app:

```
src/
  app.ts            ← composition: Api routes + handlers + docs
  handler.ts        ← web handler mounted by apps/web at /api/*
  modules/
    api/index.ts    ← the HttpApi contract (all groups), exported as @wishlist/server/api
    system/
      api.ts        ← entry: SystemApi group (endpoint contract)
      handlers.ts   ← entry: SystemHandlers (implementation layer)
      lib/          ← private: schemas, services
      tests/        ← tests through the entry points (HttpApiTest client)
```

A new feature is a new module shaped like `system/`: its group in `api.ts`, its handlers in `handlers.ts`, then add the group to `api/index.ts` and the handlers to `src/app.ts`.

## Rules

Enforced by dependency-cruiser (`.dependency-cruiser.mjs` at the app root, rules in `dependency-cruiser.base.mjs` at the repo root), all as errors:

1. **Entry-point boundary.** Code outside a module (app code or another module) imports only that module's root files, never anything in its subfolders.
2. **Intra-module freedom.** A module's own files import each other freely.
3. **Tests through the entry points.** Files in `<module>/tests/` import any module's entry points and their own `tests/` fixtures, never subfolder internals, not even their own. Nothing outside `tests/` imports from a `tests/` folder.
4. **No cycles.** Runtime dependency cycles are forbidden; type-only edges are ignored.

**No barrel files.** Don't re-export a whole subtree through one `index.ts`. Expose several small entry points instead (`index.ts`, `client.ts`, `server.ts`), and keep implementation in subfolders.

Modules are flat: one level under `src/modules/`. A module's internals can nest as deep as needed, but a module can't contain another module.

## Check

```sh
vpr lint:boundaries   # from the repo root: every app
vpr lint:boundaries   # from an app folder: that app only
```

It also runs in `vpr ready`, and so in CI.
