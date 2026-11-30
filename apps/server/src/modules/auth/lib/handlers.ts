import { Api } from "@wishlist/contracts/api";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Users } from "#/modules/auth/lib/service.ts";

export const SignUpHandlers = HttpApiBuilder.group(
  Api,
  "auth",
  Effect.fn(function* SignUpHandlers(handlers) {
    const users = yield* Users;

    return handlers.handleAll({
      signUp: ({ payload }) => users.signUp(payload),
    });
  })
);
