import { NodeRuntime } from "@effect/platform-node";
import { Effect } from "effect";

import { DEV_USER_PASSWORD, seedDevUsers } from "#/modules/auth/index.ts";
import { Database } from "#/modules/database/index.ts";

// Creates the dev Users on DATABASE_URL, migrated first, then exits.
NodeRuntime.runMain(
  seedDevUsers.pipe(
    Effect.andThen(
      Effect.logInfo(`Dev Users seeded; their password: ${DEV_USER_PASSWORD}`)
    ),
    Effect.provide(Database)
  )
);
