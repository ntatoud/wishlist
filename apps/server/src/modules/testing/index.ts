import { PgliteClient } from "@effect/sql-pglite";
import { Layer } from "effect";

import { migrate, nameTransforms } from "#/modules/database/index.ts";

/**
 * A fresh database, every migration applied, configured as the server's
 * client: Postgres compiled to WebAssembly, so no server is needed.
 */
export const TestDatabase = Layer.effectDiscard(migrate).pipe(
  Layer.provideMerge(PgliteClient.layer(nameTransforms)),
  Layer.orDie
);
