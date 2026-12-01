import { Context, Effect, Layer, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import {
  FEATURE_FLAGS,
  FeatureFlag,
  FeatureFlagStates,
  FeatureOff,
} from "@wishlist/contracts/feature-flags/feature-flag";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const Row = Schema.Struct({ enabled: Schema.Boolean, name: FeatureFlag });

type States = typeof FeatureFlagStates.Type;

/**
 * The Feature flags, read from the database on every call, never cached: an
 * Admin's change reaches every server instance at its next request (ADR 0008).
 * A SqlError is a defect.
 */
export class FeatureFlags extends Context.Service<
  FeatureFlags,
  {
    /** Whether each flag is on; one without a row is off. */
    readonly all: Effect.Effect<States>;
    /** Whether `flag` is on, for a check on the server. */
    readonly isEnabled: (
      flag: typeof FeatureFlag.Type
    ) => Effect.Effect<boolean>;
    /**
     * Fails with `FeatureOff` while `flag` is off: the first step of an
     * endpoint of a feature behind it, which declares `FeatureOff` (404).
     */
    readonly requireOn: (
      flag: typeof FeatureFlag.Type
    ) => Effect.Effect<void, typeof FeatureOff.Type>;
    /** Turns `flag` on or off, then answers every flag. */
    readonly set: (
      flag: typeof FeatureFlag.Type,
      enabled: boolean
    ) => Effect.Effect<States>;
  }
>()("@wishlist/server/feature-flags/FeatureFlags") {
  static readonly layer = Layer.effect(
    FeatureFlags,
    Effect.gen(function* layer() {
      const execute = yield* executor;

      // Only the rows of flags the code still declares.
      const rows = SqlSchema.findAll({
        Request: Schema.Void,
        Result: Row,
        execute: () =>
          execute(
            db
              .selectFrom("featureFlags")
              .select(["name", "enabled"])
              .where("name", "in", FEATURE_FLAGS)
          ),
      });

      const upsert = SqlSchema.void({
        Request: Row,
        execute: ({ name, enabled }) =>
          execute(
            db
              .insertInto("featureFlags")
              .values({ enabled, name })
              .onConflict((conflict) =>
                conflict
                  .column("name")
                  .doUpdateSet({ enabled, updatedAt: new Date() })
              )
          ),
      });

      const decodeStates = Schema.decodeUnknownEffect(FeatureFlagStates);

      const all = rows(undefined).pipe(
        Effect.flatMap((found) =>
          decodeStates({
            ...Object.fromEntries(FEATURE_FLAGS.map((flag) => [flag, false])),
            ...Object.fromEntries(
              found.map(({ name, enabled }) => [name, enabled])
            ),
          })
        ),
        Effect.orDie,
        Effect.withSpan("FeatureFlags.all")
      );

      const isEnabled = (flag: typeof FeatureFlag.Type) =>
        all.pipe(Effect.map((states) => states[flag]));

      return FeatureFlags.of({
        all,
        isEnabled,
        requireOn: (flag) =>
          isEnabled(flag).pipe(
            Effect.flatMap((on) =>
              on ? Effect.void : Effect.fail(FeatureOff.make({}))
            )
          ),
        set: (flag, enabled) =>
          upsert({ enabled, name: flag }).pipe(
            Effect.orDie,
            Effect.andThen(all),
            Effect.withSpan("FeatureFlags.set", {
              attributes: { enabled, flag },
            })
          ),
      });
    })
  );
}
