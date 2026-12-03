# A module of the web app is a folder, not an interface

`apps/server` gives every module one interface, its `index.ts`, and the `wishlist/module-boundaries` lint rule refuses an import past it. `apps/web` does not: `src/modules/<feature>/` groups the files of one feature, and any file of the app imports any other file directly (`#/modules/wishlists/wishlist-card.tsx`). The rule is on for `apps/server/src/**` only (`oxlint.config.ts`).

A server module hides a service, its queries and its handlers behind a few endpoints: a deep module, whose interface is far smaller than what it holds. A web module is mostly components, each already its own interface: a route renders one, another page reuses one. An `index.ts` there would re-export nearly every file, a barrel that hides nothing.

## Considered Options

- **An `index.ts` per module, as on the server.** It would be a barrel: in dev, a barrel makes the browser load every file it names, and the dependency optimizer keeps it whole (#116 cut a page from about 650 modules to 60 by dropping barrels). It would also blur which component a route renders, and the root `AGENTS.md` rules out barrels inside an app.
- **A lint rule naming the files a module shares** (a `public/` folder, or a list per module). It keeps imports direct, but most files are shared: `app`, `wishlists` and `friends` are imported by most other modules. The list would grow with each feature and say little.

## Consequences

- Nothing stops a module from reaching into another's files: about a third of the imports between `src/modules` files cross from one module to another. A shared piece used by many modules belongs in `app`, or in `packages/ui` when it knows nothing of the app.
- The API is the boundary that holds: the web app reaches the server only through `@wishlist/contracts` and `src/lib/api.ts`, so server code stays out of the browser whatever the web modules import.
- A test mounts the component it covers, not a module's interface (`apps/web/AGENTS.md`).
- Revisit if a web module grows logic of its own behind its components (a state machine, a sync engine): that part, not the module, may earn an interface.
