import { Api } from "@wishlist/contracts/api";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Placeholders } from "#/modules/placeholders/lib/placeholders.ts";

export const PlaceholdersHandlers = HttpApiBuilder.group(
  Api,
  "placeholders",
  Effect.fn(function* PlaceholdersHandlers(handlers) {
    const placeholders = yield* Placeholders;

    return handlers.handleAll({
      create: ({ payload }) => placeholders.create(payload.label),
      list: () => placeholders.list,
    });
  })
);
