import { Migrator } from "effect/sql";

import { createPlaceholders } from "#/database/migrations/0001-create-placeholders.ts";

// Listed by hand, not read from the file system: the server is bundled into the
// web app, where the migration files do not exist at runtime. A key is
// `<id>_<name>`; ids run from 1 with no gap.
export const migrations = Migrator.fromRecord({
  "0001_create_placeholders": createPlaceholders,
});
