import { Effect } from "effect";
import { HttpServerRequest } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@zenvie/contracts/api";

import { Users } from "#/modules/auth/lib/service.ts";
import { requestLanguage } from "#/modules/emails/index.ts";

export const AppAuthHandlers = HttpApiBuilder.group(
  Api,
  "auth",
  Effect.fn(function* AppAuthHandlers(handlers) {
    const users = yield* Users;

    return handlers.handleAll({
      devSignIn: ({ payload }) => users.devSignIn(payload.email),
      signIn: ({ payload }) => users.signIn(payload),
      signUp: ({ payload }) =>
        HttpServerRequest.HttpServerRequest.pipe(
          Effect.flatMap((request) =>
            users.signUp(payload, requestLanguage(request))
          )
        ),
    });
  })
);
