import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { Users } from "#/modules/auth/lib/service.ts";

export const AppAuthHandlers = HttpApiBuilder.group(
  Api,
  "auth",
  Effect.fn(function* AppAuthHandlers(handlers) {
    const users = yield* Users;

    return handlers.handleAll({
      changeDisplayName: ({ payload }) =>
        Effect.service(CurrentUser).pipe(
          Effect.flatMap(({ id }) =>
            users.changeDisplayName(id, payload.displayName)
          )
        ),
      changeHandle: ({ payload }) =>
        Effect.service(CurrentUser).pipe(
          Effect.flatMap(({ id }) => users.changeHandle(id, payload.handle))
        ),
      deleteMe: ({ payload }) =>
        Effect.service(CurrentUser).pipe(
          Effect.flatMap((user) => users.deleteMe(user, payload.password))
        ),
      devSignIn: ({ payload }) => users.devSignIn(payload.email),
      me: () => Effect.service(CurrentUser),
      signIn: ({ payload }) => users.signIn(payload),
      signUp: ({ payload }) => users.signUp(payload),
    });
  })
);
