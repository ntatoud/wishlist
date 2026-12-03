import { Effect, Layer } from "effect";

import { Api } from "@wishlist/contracts/api";
import { SESSION_GROUP } from "@wishlist/contracts/auth/auth";

import { AppAuthHandlers } from "#/modules/auth/lib/handlers.ts";
import { AuthHttp } from "#/modules/auth/lib/http.ts";
import { AuthLive } from "#/modules/auth/lib/live.ts";
import { Users } from "#/modules/auth/lib/service.ts";

/** The password of every User `pnpm db:seed` creates. */
export { DEV_USER_PASSWORD } from "#/modules/auth/lib/dev-users.ts";

/** Creates the dev Users on the SqlClient in context; `pnpm db:seed` runs it. */
export { seedDevUsers } from "#/modules/auth/lib/seed.ts";

/** The signed-in User's account actions; the `me` module serves them. */
export { Users } from "#/modules/auth/lib/service.ts";

/**
 * The auth endpoints of the `Api`: yielded's `session` group (Sign-in,
 * Session reads, Sign-out) and our `auth` group (Sign-up, Dev sign-in), all
 * under `/api/auth`. Requires the database, `withAuth` around the Api routes,
 * and `AuthenticatedLive`. Nothing outside this module imports its `lib/`.
 */
export const AuthModule = Layer.unwrap(
  AuthHttp.pipe(
    Effect.map((http) =>
      Layer.mergeAll(
        http.handlers(Api, { name: SESSION_GROUP }),
        AppAuthHandlers.pipe(Layer.provide(Users.layer))
      )
    )
  )
);

export { AuthenticatedLive } from "#/modules/auth/lib/authenticated.ts";

/**
 * Puts yielded's request boundary around `routes`: it reads the Session
 * cookie, checks Origin and the CSRF header, and sets cookies. Gives every
 * handler the Auth service.
 */
export const withAuth = <A, E, R>(routes: Layer.Layer<A, E, R>) =>
  Layer.unwrap(
    AuthHttp.pipe(
      Effect.map((http) =>
        routes.pipe(http.middleware, Layer.provide(AuthLive))
      )
    )
  );
