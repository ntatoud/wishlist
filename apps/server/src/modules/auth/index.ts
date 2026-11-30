import { Api } from "@wishlist/contracts/api";
import { Effect, Layer } from "effect";

import { UsersHandlers } from "#/modules/auth/lib/handlers.ts";
import { AuthHttp } from "#/modules/auth/lib/http.ts";
import { AuthLive } from "#/modules/auth/lib/live.ts";
import { Users } from "#/modules/auth/lib/service.ts";

/**
 * The auth endpoints of the `Api`: yielded's `auth` group (Session reads,
 * Sign-out) and our `users` group (Sign-up). Requires the database and
 * `withAuth` around the Api routes. Nothing outside this module imports its
 * `lib/`.
 */
export const AuthModule = Layer.unwrap(
  AuthHttp.pipe(
    Effect.map((http) =>
      Layer.mergeAll(
        http.handlers(Api),
        UsersHandlers.pipe(Layer.provide(Users.layer))
      )
    )
  )
);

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
