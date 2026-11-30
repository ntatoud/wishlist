# Yielded Auth with mapped Effect SQL storage and stateful sessions

We authenticate Users with `@yielded/auth` (beta), because it is built on Effect 4 and plugs into our `HttpApi` and `SqlClient` directly, where Better Auth or a hand-rolled solution would sit outside the Effect runtime. Its tables are mapped onto our own Kysely migrations through `@yielded/auth-persistence` rather than its managed Drizzle tables, so the schema keeps a single migration system and auth writes share the Effect SQL transaction with application writes. Sessions are stateful (stored in Postgres) so Sign-out and revocation take effect immediately.

## Consequences

- The table prefix `auth_` and the `users` columns yielded maps (`enabled`, `auth_revision`) are bound to the mapping: renaming them needs a coordinated migration and mapping change.
- yielded ships no browser action for password registration, so Sign-up is our own action that registers the User and then signs them in.
- yielded provides authentication only. Authorization (who may see or change a wishlist) lives in our domain services, keyed on the User id from the Session.
- The library is in beta: pin the exact version and expect API changes on upgrade.
