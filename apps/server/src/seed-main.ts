import { NodeRuntime } from "@effect/platform-node";
import { DEV_USERS } from "@wishlist/contracts/auth/dev-sign-in";
import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";

import { AppLayer } from "#/app.ts";
import { AppUrl } from "#/env.ts";
import { DEV_USER_PASSWORD } from "#/modules/auth/index.ts";
import { Database } from "#/modules/database/index.ts";

const CREATED = 201;
const EMAIL_ALREADY_USED = 409;

/** Logs what Sign-up answered for `email`; anything but 201 or 409 is a defect. */
const report = (email: string, response: Response) => {
  if (response.status === CREATED) {
    return Effect.logInfo(`Created ${email}`);
  }

  if (response.status === EMAIL_ALREADY_USED) {
    return Effect.logInfo(`Kept ${email}: it already exists`);
  }

  return Effect.promise(async () => await response.text()).pipe(
    Effect.flatMap((body) =>
      Effect.die(
        new Error(`Could not create ${email}: ${response.status} ${body}`)
      )
    )
  );
};

// Creates the dev Users (`DEV_USERS`) on DATABASE_URL, migrated first, then
// exits. They sign up through the app's own Sign-up endpoint, as the browser
// would: yielded only registers a User inside a request. A User already there
// is kept as is, so the seed can run again.
const seed = Effect.gen(function* seed() {
  const { origin } = yield* AppUrl;

  const app = yield* Effect.acquireRelease(
    Effect.sync(() =>
      HttpRouter.toWebHandler(AppLayer.pipe(Layer.provide(Database)), {
        disableLogger: true,
      })
    ),
    ({ dispose }) => Effect.promise(dispose)
  );

  for (const user of DEV_USERS) {
    const response = yield* Effect.promise(
      async () =>
        await app.handler(
          new Request(`${origin}/api/auth/sign-up`, {
            body: JSON.stringify({ ...user, password: DEV_USER_PASSWORD }),
            headers: {
              "content-type": "application/json",
              origin,
              "x-effect-auth-csrf": "1",
            },
            method: "POST",
          })
        )
    );

    yield* report(user.email, response);
  }

  yield* Effect.logInfo(
    `Dev Users seeded; their password: ${DEV_USER_PASSWORD}`
  );
});

NodeRuntime.runMain(Effect.scoped(seed));
