import { Api } from "@wishlist/contracts/api";
import { Effect, Layer } from "effect";

import { AccountHandlers } from "#/modules/auth/lib/handlers.ts";
import { AuthHttp, AuthLive, CryptoLive } from "#/modules/auth/lib/live.ts";
import { Accounts } from "#/modules/auth/lib/service.ts";

/**
 * The auth endpoints of the `Api`: yielded's `auth` group (Session reads,
 * Sign-out) and our `account` group (Sign-up). Requires the database and
 * `withAuth` around the Api routes. Nothing outside this module imports its
 * `lib/`.
 */
export const AuthModule = Layer.unwrap(
  AuthHttp.pipe(
    Effect.map((http) =>
      Layer.mergeAll(
        http.handlers(Api),
        AccountHandlers.pipe(
          Layer.provide(Accounts.layer),
          Layer.provide(CryptoLive)
        )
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
