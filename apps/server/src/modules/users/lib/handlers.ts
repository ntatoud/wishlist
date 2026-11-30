import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";

import { Users } from "#/modules/users/lib/service.ts";

export const UsersHandlers = HttpApiBuilder.group(
  Api,
  "users",
  Effect.fn(function* UsersHandlers(handlers) {
    const users = yield* Users;

    return handlers.handle("list", () => users.list);
  })
);
