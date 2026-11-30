import { Api } from "@wishlist/contracts/api";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Users } from "#/modules/auth/lib/service.ts";

export const UsersHandlers = HttpApiBuilder.group(
  Api,
  "users",
  Effect.fn(function* UsersHandlers(handlers) {
    const users = yield* Users;

    return handlers.handleAll({
      signUp: ({ payload }) => users.signUp(payload),
    });
  })
);
