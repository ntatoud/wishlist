# A Deploy Preview's database is emptied and seeded by its build, once

A Deploy Preview's database branch starts as a copy of production (ADR 0007), and preview URLs are public. Neither offers masking, so the Deploy Preview build runs `apps/server/src/reset-preview-main.ts` before it builds the app: it migrates the branch, empties every table, and runs the seed of `pnpm db:seed` (`src/seed.ts`). A preview then holds the same data as a local database: the dev Users, Friends, with their Wishlists.

## Considered Options

- Anonymizing the copy: production's shapes of data, but every new column with personal data would need a rule, and one forgotten leaks it on a public URL.
- Emptying or seeding on the server's first request, as the migrations run: the production bundle would carry code that erases its data, held back only by a context baked into the build.

## Consequences

- Only the Deploy Preview build (`apps/web/scripts/build-deploy-preview.sh`) runs it, and the script refuses unless `CONTEXT` is `deploy-preview`. It reads `PREVIEW_DATABASE_URL`, the branch that build made, never `DATABASE_URL`. Branch deploys do not run it: nothing says they get a branch of their own.
- It runs once per branch: a `data_replacement` row marks the branch filled, and a later build of the same preview sees it and changes nothing, so data created on the preview survives. The seed runs after the emptying commits (yielded refuses to register a User inside a transaction it does not own), so a seed that fails leaves the row unfilled, and the next build empties and seeds again.
- A failure fails the build: a preview never goes live on production's data.
- Dev sign-in is on in a Deploy Preview, as in development: the build bakes its context into the bundle (`__NETLIFY_CONTEXT__`, `apps/web/vite.config.ts`), since a function sees no CONTEXT. Anyone with a preview's URL can sign in as any dev User, the Admin included; the data is the seed's alone, and production's build bakes `production`.
- A new table emptied by the `users` cascade needs nothing; one that does not reference `users` goes in the `TRUNCATE` of `replace-data.ts`.
