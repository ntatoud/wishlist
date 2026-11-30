# Access is checked against Permissions, which a Role grants

What a User may do beyond reaching a signed-in endpoint is a Permission named `resource:action` (`users:list`). Every User holds the default Permissions, and a Role (only `admin` today, stored as a nullable `role` column) adds more. Endpoints and pages check Permissions, never the Role, so a second Role (say, support with `users:list` only) needs a new entry in the mapping and nothing else. A per-wishlist check (owner, shared with) is a separate rule in the domain service, and a Permission never replaces it (ADR 0001).

## Considered Options

- Checking the Role directly (`AdminOnly`, a guard on `/admin`): simpler with one Role, but every check would need rewriting when a second Role arrives.
- A single `admin:access` Permission for the whole `/admin` area: the Role under another name, which would show every Admin page to any future Role.
- Keeping the Role-to-Permissions mapping on the server and sending each User only their Permissions: rejected, because the web app needs the mapping to guard pages, hide links and redirect.

## Consequences

- The Permission names and `permissionsOf(role)` live in `packages/contracts` and ship to the browser. That is fine because the mapping is not a secret: the server enforces every Permission on its own.
- `auth.me` returns the User's `role`; the web app derives Permissions with the same `permissionsOf`.
- The Role is read from the database on every request behind `Authenticated`, not from Session claims, which are resolved once at Sign-in and would keep a demoted Admin's rights until Sign-out.
- Every endpoint behind `Authenticated` declares exactly one Permission; endpoints that need no Session declare none. A missing declaration fails a test.
- Every route under `_authenticated/admin/` declares its Permission in `staticData`. The `admin` layout renders the Forbidden page in place (403 on the server render, URL kept) when the User lacks it, and the Admin nav link shows when the User holds the Permission of at least one Admin page.
- A refused endpoint answers 403 with a `Forbidden` tagged struct (ADR 0002).
