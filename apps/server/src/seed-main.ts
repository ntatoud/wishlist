import { NodeRuntime } from "@effect/platform-node";
import { Api } from "@wishlist/contracts/api";
import { DEV_USERS } from "@wishlist/contracts/auth/dev-sign-in";
import { Effect, Layer } from "effect";
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  HttpRouter,
} from "effect/http";
import { HttpApiClient } from "effect/http-api";

import { AppLayer } from "#/app.ts";
import { AppUrl } from "#/env.ts";
import { DEV_USER_PASSWORD } from "#/modules/auth/index.ts";
import { Database } from "#/modules/database/index.ts";

/**
 * The app's handler, run in this process on DATABASE_URL (migrated first),
 * as the `fetch` of an HttpClient: requests never leave the process.
 */
const InProcessHttpClient = Layer.unwrap(
  Effect.gen(function* InProcessHttpClient() {
    const { handler } = yield* Effect.acquireRelease(
      Effect.sync(() =>
        HttpRouter.toWebHandler(AppLayer.pipe(Layer.provide(Database)), {
          disableLogger: true,
        })
      ),
      ({ dispose }) => Effect.promise(dispose)
    );

    return FetchHttpClient.layer.pipe(
      Layer.provide(
        Layer.succeed(
          FetchHttpClient.Fetch,
          async (input, init) => await handler(new Request(input, init))
        )
      )
    );
  })
);

// Creates the dev Users (`DEV_USERS`), then exits. They sign up through the
// app's own Sign-up endpoint, as the browser would: yielded only registers a
// User inside a request. A User already there is kept as is, so the seed can
// run again.
const seed = Effect.gen(function* seed() {
  const { origin } = yield* AppUrl;

  // What the browser sends: the app's origin, and the CSRF header of its
  // client.
  const client = yield* HttpApiClient.make(Api, {
    baseUrl: origin,
    transformClient: HttpClient.mapRequest(
      HttpClientRequest.setHeaders({ origin, "x-effect-auth-csrf": "1" })
    ),
  });

  for (const user of DEV_USERS) {
    yield* client.auth
      .signUp({ payload: { ...user, password: DEV_USER_PASSWORD } })
      .pipe(
        Effect.andThen(Effect.logInfo(`Created ${user.email}`)),
        Effect.catchTag("EmailAlreadyUsed", () =>
          Effect.logInfo(`Kept ${user.email}: it already exists`)
        ),
        Effect.orDie
      );
  }

  yield* Effect.logInfo(
    `Dev Users seeded; their password: ${DEV_USER_PASSWORD}`
  );
});

NodeRuntime.runMain(
  seed.pipe(Effect.provide(InProcessHttpClient), Effect.scoped)
);
