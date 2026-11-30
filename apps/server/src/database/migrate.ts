import { NodeRuntime } from "@effect/platform-node";
import { Effect, Layer } from "effect";

import { Database } from "#/database/database.ts";

// Runs the pending migrations on DATABASE_URL, then exits.
NodeRuntime.runMain(
  Layer.build(Database).pipe(
    Effect.scoped,
    Effect.andThen(Effect.logInfo("Database migrated"))
  )
);
