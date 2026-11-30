# Wishlist

A pnpm monorepo on Vite+ (`vp`, see `CLAUDE.md`). `apps/web` is the TanStack Start UI and serves the API of `apps/server`, an Effect `HttpApi` app, under `/api`. Shared code lives in `packages/*`.

## Read first

Read the matching file before changing code in that area; the factory's Review enforces them.

| Area                                  | Read first                |
| ------------------------------------- | ------------------------- |
| UI, routes, forms in an app           | `apps/web/AGENTS.md`      |
| API, modules, database                | `apps/server/AGENTS.md`   |
| Components and the Tailwind theme     | `packages/ui/AGENTS.md`   |
| Form controls                         | `packages/form/AGENTS.md` |
| Decisions and their reasons           | `docs/adr/`               |
| Software factory (`factory:*` labels) | `factory/README.md`       |

`packages/ui`, `packages/form` and `packages/brand` come from ntatoud/quack-starter and keep its style (see the override in `oxlint.config.ts`).

## Verifying

`vp check` and `vp test`. `pnpm exec ultracite fix` fixes lint and format; the Write/Edit hook already runs it.

## Code graph

T3 Code gives agents in this project the `graphify` MCP server, which reads a local code graph of the worktree from `graphify-out/` (gitignored; `.vite-hooks/graphify-refresh` rebuilds it on `vp install`, and after a branch switch, a pull or a rebase). Ask it first about structure: where a symbol is defined, what depends on it, how two pieces connect. Grep stays the tool for literal strings and config. The graph only sees code as of its last build: after changing code, run `graphify update .` (about a second, no model calls) before asking it again. Without the tools or the graph, carry on with grep.

## Documentation

An `AGENTS.md` holds what an agent would get wrong from reading the code alone: conventions, traps, and the reason behind a choice. Before adding a line, ask what an agent would break without it; if the code answers the question, leave the line out.

- Keep out anything that drifts with each feature: lists of modules, components, routes, endpoints, exports or fields, step-by-step accounts of how a feature works, and PR summaries. The code records them.
- A feature PR changes an `AGENTS.md` only when it adds or changes a convention. Rewrite the rule in place, and delete what it replaces; never append an account of the new feature.
- Point to an example in the code (`src/modules/placeholders`) instead of describing it.
- A reason that spans files goes in an ADR (`docs/adr/`); a local one in a short comment next to the code.

## Taste

- When a hook dependency rule fires, first check whether the effect is needed, and whether adding the dependency changes when it runs.
- In JSX, work out a multi-way condition in a variable or helper above the `return`, not in a chain of ternaries.
- No barrel files inside an app; a package's entry point is fine.
- No new TODO or FIXME. For an existing one, do the task, delete it if it's done, or leave it; never reword it to get past the linter.
- If a rule here fights the task, say so and get a human's sign-off before breaking it.
