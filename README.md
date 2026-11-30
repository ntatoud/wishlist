<img src="assets/icon.svg" width="64" height="64" alt="">

# wishlist

Vite+ monorepo (pnpm workspaces).

| Path             | What                                        |
| ---------------- | ------------------------------------------- |
| `apps/web`       | TanStack Start + React 19 + Tailwind v4 app |
| `packages/utils` | Shared TypeScript library (built by tsdown) |

## Commands

```sh
vp install        # install dependencies
vp dev apps/web   # or `vpr dev`: start the web app on :3000
vp check          # format check, lint, type check
vp run -r test    # tests in every workspace
vp run -r build   # build every workspace
vpr fix           # ultracite fix: format and autofix lint issues
```

## Lint and format

Rules come from [Ultracite](https://ultracite.ai) (Oxlint + Oxfmt) and live outside `vite.config.ts`:

- `oxlint.config.ts`, `oxfmt.config.ts`: root config.
- `apps/web/oxlint.config.ts`: React and TanStack presets for the web app.

The root `vite.config.ts` imports them so `vp check`, `vp lint` and `vp fmt` use the same rules as `ultracite check`. `vp lint` only reads the root config, so a workspace's extra presets are folded in there as overrides scoped to that workspace: add new ones the same way.
