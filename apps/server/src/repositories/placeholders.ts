import { executor } from "@wishlist/effect-kysely/kysely";
import { Context, Effect, Layer, Schema } from "effect";
import type { SqlError } from "effect/sql/SqlError";

import { db } from "../database/db.ts";
import type { NewPlaceholderInput } from "../domain/new-placeholder.ts";
import { Placeholder } from "../domain/placeholder.ts";

const LIST_LIMIT = 50;

const decodeRows = Schema.decodeUnknownEffect(Schema.Array(Placeholder));

// A row that does not match the schema is a bug, not a request error.
const toPlaceholders = (rows: readonly unknown[]) =>
  decodeRows(rows).pipe(Effect.orDie);

export class Placeholders extends Context.Service<
  Placeholders,
  {
    readonly list: Effect.Effect<readonly Placeholder[], SqlError>;
    readonly create: (
      input: NewPlaceholderInput
    ) => Effect.Effect<Placeholder, SqlError>;
  }
>()("wishlist/repositories/Placeholders") {
  static readonly layer = Layer.effect(
    Placeholders,
    Effect.gen(function* makePlaceholders() {
      const execute = yield* executor;

      const list = execute(
        db
          .selectFrom("placeholders")
          .selectAll()
          .orderBy("createdAt", "desc")
          .limit(LIST_LIMIT)
      ).pipe(
        Effect.flatMap(toPlaceholders),
        Effect.withSpan("Placeholders.list")
      );

      const create = Effect.fn("Placeholders.create")(function* create({
        label,
      }: NewPlaceholderInput) {
        const rows = yield* execute(
          db.insertInto("placeholders").values({ label }).returningAll()
        );

        const [created] = yield* toPlaceholders(rows);

        if (created === undefined) {
          return yield* Effect.die(
            new Error("INSERT … RETURNING returned no row")
          );
        }

        return created;
      });

      return Placeholders.of({ create, list });
    })
  );
}
