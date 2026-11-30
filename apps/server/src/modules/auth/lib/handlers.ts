import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/authenticated";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Users } from "#/modules/auth/lib/service.ts";

export const AppAuthHandlers = HttpApiBuilder.group(
  Api,
  "auth",
  Effect.fn(function* AppAuthHandlers(handlers) {
    const users = yield* Users;

    return handlers.handleAll({
      me: () => Effect.service(CurrentUser),
      signUp: ({ payload }) => users.signUp(payload),
    });
  })
);
