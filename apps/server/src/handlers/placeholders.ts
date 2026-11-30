import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "../api/api.ts";
import { Placeholders } from "../repositories/placeholders.ts";

export const PlaceholdersHandlers = HttpApiBuilder.group(
  Api,
  "placeholders",
  Effect.fn(function* PlaceholdersHandlers(handlers) {
    const placeholders = yield* Placeholders;

    // A database failure is a 500: the API declares no error for it.
    return handlers
      .handle("list", () => placeholders.list.pipe(Effect.orDie))
      .handle("create", ({ payload }) =>
        placeholders.create(payload).pipe(Effect.orDie)
      );
  })
);
