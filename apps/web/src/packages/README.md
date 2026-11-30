# Packages

Each folder here is a **deep module**: a lot of behaviour behind a small interface. Its public surface is its **entry points**, the files at the package root. Everything in a subfolder is private.

```
src/packages/
  <name>/
    index.ts      ← entry point (public): import this from outside
    client.ts     ← another entry point: a package may expose several
    lib/          ← implementation: private, files import each other freely
    tests/        ← tests and fixtures: private
```

Copy `example/` to start a new package, or delete it.

## Rules

Enforced by dependency-cruiser (`.dependency-cruiser.mjs` at the app root, rules in `dependency-cruiser.base.mjs` at the repo root), all as errors:

1. **Entry-point boundary.** Code outside a package (app code or another package) imports only that package's root files, never anything in its subfolders.
2. **Intra-package freedom.** A package's own files import each other freely.
3. **Tests through the entry points.** Files in `<pkg>/tests/` import any package's entry points and their own `tests/` fixtures, never subfolder internals, not even their own. Nothing outside `tests/` imports from a `tests/` folder.
4. **No cycles.** Runtime dependency cycles are forbidden; type-only edges are ignored.

**No barrel files.** Don't re-export a whole subtree through one `index.ts`. Expose several small entry points instead (`index.ts`, `client.ts`, `server.ts`), and keep implementation in subfolders.

Packages are flat: one level under `src/packages/`. A package's internals can nest as deep as needed, but a package can't contain another package.

## Check

```sh
vpr lint:boundaries   # from the repo root: every app
vpr lint:boundaries   # from an app folder: that app only
```

It also runs in `vpr ready`, and so in CI.
