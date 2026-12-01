import { Effect, Schema } from "effect";
import type { Cause } from "effect";
import { SqlSchema } from "effect/sql";
import type { SqlError } from "effect/sql";
import { sql } from "kysely";

import { Circle, CircleNameTaken } from "@wishlist/contracts/circles/circle";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db, makeLockUser } from "#/modules/database/index.ts";

// `count` is a bigint, which drivers answer as a string. A correlated
// subquery, so an insert and an update return it too.
const columns = [
  "id",
  "name",
  "createdAt",
  sql<number>`(SELECT count(*)::int FROM circle_members WHERE circle_members.circle_id = circles.id)`.as(
    "friendCount"
  ),
] as const;

const OwnedBy = Schema.Struct({ id: Schema.String, ownerId: Schema.String });

const Named = Schema.Struct({ name: Schema.String, ownerId: Schema.String });

/** The Owner's Circle `id`, or no row. */
const owned = ({ id, ownerId }: typeof OwnedBy.Type) =>
  db.updateTable("circles").where("id", "=", id).where("ownerId", "=", ownerId);

/**
 * A write that the unique key refused, as another Circle of the Owner holds
 * the name: `CircleNameTaken`. Any other error is a defect.
 */
const refusingTakenName = <A>(
  effect: Effect.Effect<
    A,
    SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
  >
) =>
  effect.pipe(
    Effect.catchTags({
      NoSuchElementError: Effect.die,
      SchemaError: Effect.die,
      SqlError: (error) =>
        error.reason._tag === "UniqueViolation"
          ? Effect.fail(CircleNameTaken.make({}))
          : Effect.die(error),
    })
  );

/** The queries that read `circles` and lock their Owner. */
const makeCircleReadQueries = Effect.gen(function* makeCircleReadQueries() {
  const execute = yield* executor;

  const listOf = SqlSchema.findAll({
    Request: Schema.String,
    Result: Circle,
    execute: (ownerId) =>
      execute(
        db
          .selectFrom("circles")
          .select(columns)
          .where("ownerId", "=", ownerId)
          .orderBy(sql`lower(name)`)
          .orderBy("id")
      ),
  });

  const countOf = SqlSchema.findOne({
    Request: Schema.String,
    Result: Schema.Struct({ count: Schema.Int }),
    execute: (ownerId) =>
      execute(
        db
          .selectFrom("circles")
          .select(sql<number>`count(*)::int`.as("count"))
          .where("ownerId", "=", ownerId)
      ),
  });

  return {
    countOf: (ownerId: string) =>
      countOf(ownerId).pipe(
        Effect.map(({ count }) => count),
        Effect.orDie
      ),
    listOf: (ownerId: string) => listOf(ownerId).pipe(Effect.orDie),
    lockOwner: yield* makeLockUser,
  };
});

/** The queries that write `circles`. */
const makeCircleWriteQueries = Effect.gen(function* makeCircleWriteQueries() {
  const execute = yield* executor;

  const insert = SqlSchema.findOne({
    Request: Named,
    Result: Circle,
    execute: (values) =>
      execute(db.insertInto("circles").values(values).returning(columns)),
  });

  const rename = SqlSchema.findOneOption({
    Request: Schema.Struct({ ...OwnedBy.fields, name: Schema.String }),
    Result: Circle,
    execute: ({ id, ownerId, name }) =>
      execute(
        owned({ id, ownerId })
          .set({ name, updatedAt: new Date() })
          .returning(columns)
      ),
  });

  const remove = SqlSchema.findOneOption({
    Request: OwnedBy,
    Result: Schema.Struct({ id: Schema.String }),
    execute: ({ id, ownerId }) =>
      execute(
        db
          .deleteFrom("circles")
          .where("id", "=", id)
          .where("ownerId", "=", ownerId)
          .returning("id")
      ),
  });

  return {
    insert: (values: typeof Named.Type) => refusingTakenName(insert(values)),
    remove: (circle: typeof OwnedBy.Type) => remove(circle).pipe(Effect.orDie),
    /** The renamed Circle, or none when it is not the Owner's. */
    rename: (circle: typeof OwnedBy.Type, name: string) =>
      refusingTakenName(rename({ ...circle, name })),
  };
});

/**
 * The queries of `circles`. Each one sees only the given Owner's Circles. A
 * SqlError, or a row that does not decode, is a defect, but the name an
 * insert or a rename takes from another Circle: `CircleNameTaken`.
 */
export const makeCircleQueries = Effect.gen(function* makeCircleQueries() {
  return {
    ...(yield* makeCircleReadQueries),
    ...(yield* makeCircleWriteQueries),
  };
});
