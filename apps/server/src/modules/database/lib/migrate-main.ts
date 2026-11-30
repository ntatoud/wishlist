import { NodeRuntime } from "@effect/platform-node";
import { Effect, Layer } from "effect";

import { Database } from "#/modules/database/lib/client.ts";

// Runs the pending migrations on DATABASE_URL, then exits.
NodeRuntime.runMain(
  Layer.build(Database).pipe(
    Effect.scoped,
    Effect.andThen(Effect.logInfo("Database migrated"))
  )
);
