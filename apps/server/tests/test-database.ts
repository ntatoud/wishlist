import { PgliteClient } from "@effect/sql-pglite";
import { Layer, String } from "effect";
import { Migrator } from "effect/sql";

import { migrations } from "../src/database/migrations.ts";

const runMigrations = Migrator.make({});

/**
 * A fresh database, every migration applied, configured as the server's
 * client: Postgres compiled to WebAssembly, so no server is needed.
 */
export const TestDatabase = Layer.effectDiscard(
  runMigrations({ loader: migrations })
).pipe(
  Layer.provideMerge(
    PgliteClient.layer({
      transformQueryNames: String.camelToSnake,
      transformResultNames: String.snakeToCamel,
    })
  ),
  Layer.orDie
);
