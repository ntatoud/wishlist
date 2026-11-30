import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "../../../api/api.ts";
import { Placeholders } from "./placeholders.ts";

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
