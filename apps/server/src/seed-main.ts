import { NodeRuntime } from "@effect/platform-node";
import { Effect } from "effect";

import { DEV_USER_PASSWORD } from "@wishlist/contracts/auth/dev-sign-in";

import { MigratedDatabase } from "#/modules/database/index.ts";
import { seed } from "#/seed.ts";

// Seeds DATABASE_URL, migrated first, then exits.
NodeRuntime.runMain(
  seed.pipe(
    Effect.andThen(
      Effect.logInfo(
        `Database seeded; the dev Users' password: ${DEV_USER_PASSWORD}`
      )
    ),
    Effect.provide(MigratedDatabase)
  )
);
