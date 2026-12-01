import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/lib/db.ts";

/**
 * Makes `lockUser`: holds a User's row until the transaction ends, so two
 * writes that check a per-User limit run one after the other and the second
 * sees the first's row. A SqlError is a defect.
 */
export const makeLockUser = Effect.gen(function* makeLockUser() {
  const execute = yield* executor;

  const lock = SqlSchema.void({
    Request: Schema.String,
    execute: (userId) =>
      execute(
        db.selectFrom("users").select("id").where("id", "=", userId).forUpdate()
      ),
  });

  return (userId: string) => lock(userId).pipe(Effect.orDie);
});
