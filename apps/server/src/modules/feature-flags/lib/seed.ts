import { Effect } from "effect";

import {
  FEATURE_FLAGS,
  featureFlagKind,
} from "@wishlist/contracts/feature-flags/feature-flag";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const RELEASE_FLAGS = FEATURE_FLAGS.filter(
  (flag) => featureFlagKind(flag) === "release"
);

/**
 * Turns every Release flag on, locally and on a Deploy Preview, which exist to
 * show unfinished work (ADR 0008); Operational flags stay off. A flag already
 * set keeps its state, so the seed can run again.
 */
export const seedReleaseFlags = Effect.gen(function* seedReleaseFlags() {
  if (RELEASE_FLAGS.length === 0) {
    return;
  }

  const execute = yield* executor;

  yield* execute(
    db
      .insertInto("featureFlags")
      .values(RELEASE_FLAGS.map((name) => ({ enabled: true, name })))
      .onConflict((conflict) => conflict.column("name").doNothing())
  );
}).pipe(Effect.orDie);
