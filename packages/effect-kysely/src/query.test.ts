import { assert, it } from "@effect/vitest";
import { Cause, Effect } from "effect";
import { describe, expectTypeOf } from "vite-plus/test";

import { dying } from "#/query.ts";

class Boom {
  readonly _tag = "Boom";
}

describe("dying()", () => {
  it.effect("answers what the query answers, for its request", () =>
    Effect.gen(function* answers() {
      const double = dying((n: number) => Effect.succeed(n * 2));

      assert.strictEqual(yield* double(21), 42);
    })
  );

  it.effect("turns the query's error into a defect", () =>
    Effect.gen(function* dies() {
      const boom = new Boom();
      const failing = dying((_: string) => Effect.fail(boom));

      expectTypeOf(failing).returns.toEqualTypeOf<Effect.Effect<never>>();

      const cause = yield* failing("anything").pipe(
        Effect.sandbox,
        Effect.flip
      );

      assert.isTrue(Cause.hasDies(cause));
      assert.isFalse(Cause.hasFails(cause));
      assert.strictEqual(Cause.squash(cause), boom);
    })
  );
});
