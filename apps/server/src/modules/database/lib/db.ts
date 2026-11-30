import { CamelCasePlugin } from "kysely";

import { postgres } from "@wishlist/effect-kysely/kysely";

import type { DB } from "#/modules/database/lib/db.gen.ts";

// Columns are snake_case in SQL, as the SqlClient writes them; rows come back
// camelCase. Run a query with `executor` from @wishlist/effect-kysely/kysely.
export const db = postgres<DB>({ plugins: [new CamelCasePlugin()] });
