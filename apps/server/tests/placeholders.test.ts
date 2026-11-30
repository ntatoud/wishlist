import { PgliteClient } from "@effect/sql-pglite";
import { assert, it } from "@effect/vitest";
import { executor } from "@wishlist/effect-kysely/kysely";
import { Duration, Effect, Layer, String } from "effect";

import { db } from "../src/database/db.ts";
import { createPlaceholders } from "../src/database/migrations/0001-create-placeholders.ts";

// The migration, on Postgres compiled to WebAssembly: no server needed.
const Migrated = Layer.effectDiscard(createPlaceholders).pipe(
  Layer.provideMerge(
    PgliteClient.layer({
      transformQueryNames: String.camelToSnake,
      transformResultNames: String.snakeToCamel,
    })
  ),
  Layer.orDie
);

it.layer(Migrated, { timeout: Duration.seconds(30) })(
  "placeholders",
  (database) => {
    database.effect("fills in the id and createdAt of a new row", () =>
      Effect.gen(function* insertsPlaceholder() {
        const execute = yield* executor;

        const [row] = yield* execute(
          db
            .insertInto("placeholders")
            .values({ label: "first" })
            .returningAll()
        );

        assert.strictEqual(row?.label, "first");
        assert.match(row?.id ?? "", /^[0-9a-f-]{36}$/u);
        assert.instanceOf(row?.createdAt, Date);
      })
    );
  }
);
