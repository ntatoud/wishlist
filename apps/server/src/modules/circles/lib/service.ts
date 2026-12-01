import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";

import {
  CircleLimitReached,
  CircleNotFound,
  MAX_CIRCLES,
} from "@wishlist/contracts/circles/circle";
import type {
  Circle,
  CircleNameTaken,
} from "@wishlist/contracts/circles/circle";

import { makeCircleQueries } from "#/modules/circles/lib/queries.ts";
import { inTransaction } from "#/modules/database/index.ts";

type NotFound = typeof CircleNotFound.Type;

type NameTaken = typeof CircleNameTaken.Type;

const found = Effect.fromOption(() => CircleNotFound.make({}));

/**
 * The Circles of their Owner. Every action takes the Owner's id and touches
 * only their Circles: another User's is not found, so a Friend in it learns
 * nothing of it.
 */
export class Circles extends Context.Service<
  Circles,
  {
    readonly list: (ownerId: string) => Effect.Effect<readonly Circle[]>;
    readonly create: (
      ownerId: string,
      name: string
    ) => Effect.Effect<Circle, NameTaken | typeof CircleLimitReached.Type>;
    readonly rename: (
      ownerId: string,
      id: string,
      name: string
    ) => Effect.Effect<Circle, NotFound | NameTaken>;
    readonly delete: (
      ownerId: string,
      id: string
    ) => Effect.Effect<void, NotFound>;
  }
>()("@wishlist/server/circles/Circles") {
  static readonly layer = Layer.effect(
    Circles,
    Effect.gen(function* layer() {
      const queries = yield* makeCircleQueries;
      const sql = yield* SqlClient.SqlClient;

      // The lock on the Owner holds the limit when two creates race; the
      // unique key, the name.
      const create = Effect.fn("Circles.create")(function* create(
        ownerId: string,
        name: string
      ) {
        yield* queries.lockOwner(ownerId);

        if ((yield* queries.countOf(ownerId)) >= MAX_CIRCLES) {
          return yield* Effect.fail(CircleLimitReached.make({}));
        }

        return yield* queries.insert({ name, ownerId });
      }, inTransaction(sql));

      return Circles.of({
        create,
        delete: (ownerId, id) =>
          queries
            .remove({ id, ownerId })
            .pipe(
              Effect.flatMap(found),
              Effect.asVoid,
              Effect.withSpan("Circles.delete")
            ),
        list: (ownerId) =>
          queries.listOf(ownerId).pipe(Effect.withSpan("Circles.list")),
        rename: (ownerId, id, name) =>
          queries
            .rename({ id, ownerId }, name)
            .pipe(Effect.flatMap(found), Effect.withSpan("Circles.rename")),
      });
    })
  );
}
