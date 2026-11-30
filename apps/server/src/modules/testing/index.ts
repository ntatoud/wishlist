import { PgliteClient } from "@effect/sql-pglite";
import { ConfigProvider, Layer } from "effect";

import { migrate, nameTransforms } from "#/modules/database/index.ts";

/**
 * A fresh database, every migration applied, configured as the server's
 * client: Postgres compiled to WebAssembly, so no server is needed.
 */
export const TestDatabase = Layer.effectDiscard(migrate).pipe(
  Layer.provideMerge(PgliteClient.layer(nameTransforms)),
  Layer.orDie
);

/** The origin `TestEnv` serves the app on. */
export const TEST_APP_URL = "http://localhost:3000";

/** The server `Env` of the tests: the app on loopback HTTP. */
export const TestEnv = ConfigProvider.layer(
  ConfigProvider.fromEnvRecord({ APP_URL: TEST_APP_URL })
);
