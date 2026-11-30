import { Layer } from "effect";

import { PlaceholdersHandlers } from "#/modules/placeholders/lib/handlers.ts";
import { Placeholders } from "#/modules/placeholders/lib/service.ts";

/**
 * The placeholders endpoints of the `Api`. Requires the database. Nothing
 * outside this module imports its `lib/`.
 */
export const PlaceholdersModule = PlaceholdersHandlers.pipe(
  Layer.provide(Placeholders.layer)
);
