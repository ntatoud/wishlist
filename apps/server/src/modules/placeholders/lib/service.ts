import { Context, Effect, Layer, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { Placeholder } from "@wishlist/contracts/placeholders/placeholder";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const LIST_LIMIT = 50;

// The queries are the module's own: no repository between them and the
// handlers. A SqlError, or a row that does not decode, is a defect: the
// endpoints declare no error for it, so it answers 500.
export class Placeholders extends Context.Service<
  Placeholders,
  {
    readonly list: Effect.Effect<readonly Placeholder[]>;
    readonly create: (label: string) => Effect.Effect<Placeholder>;
  }
>()("@wishlist/server/placeholders/Placeholders") {
  static readonly layer = Layer.effect(
    Placeholders,
    Effect.gen(function* layer() {
      const execute = yield* executor;

      const latest = SqlSchema.findAll({
        Request: Schema.Void,
        Result: Placeholder,
        execute: () =>
          execute(
            db
              .selectFrom("placeholders")
              .selectAll()
              .orderBy("createdAt", "desc")
              .orderBy("id")
              .limit(LIST_LIMIT)
          ),
      });

      // One statement: Postgres fills in the id and createdAt.
      const insert = SqlSchema.findOne({
        Request: Schema.String,
        Result: Placeholder,
        execute: (label) =>
          execute(
            db.insertInto("placeholders").values({ label }).returningAll()
          ),
      });

      return Placeholders.of({
        create: (label) =>
          insert(label).pipe(
            Effect.orDie,
            Effect.withSpan("Placeholders.create")
          ),
        list: latest(undefined).pipe(
          Effect.orDie,
          Effect.withSpan("Placeholders.list")
        ),
      });
    })
  );
}
