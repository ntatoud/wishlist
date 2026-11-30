import { Api } from "@wishlist/contracts/api";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Accounts } from "#/modules/auth/lib/service.ts";

export const AccountHandlers = HttpApiBuilder.group(
  Api,
  "account",
  Effect.fn(function* AccountHandlers(handlers) {
    const accounts = yield* Accounts;

    return handlers.handleAll({
      signUp: ({ payload }) => accounts.signUp(payload),
    });
  })
);
