import { Effect } from "effect";
import { HttpEffect, HttpServerResponse } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";
import { dataExportFileName } from "@wishlist/contracts/auth/data-export";
import type { DataExport } from "@wishlist/contracts/auth/data-export";

import { Users } from "#/modules/auth/lib/service.ts";

/** Makes the JSON answer download as a file, named for the User and the day. */
const downloadAs = (dataExport: typeof DataExport.Type) =>
  HttpEffect.appendPreResponseHandler((_request, response) =>
    Effect.succeed(
      HttpServerResponse.setHeader(
        response,
        "content-disposition",
        `attachment; filename="${dataExportFileName(dataExport)}"`
      )
    )
  );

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
      exportMyData: ({ payload }) =>
        Effect.service(CurrentUser).pipe(
          Effect.flatMap((user) => users.exportMyData(user, payload.password)),
          Effect.tap(downloadAs)
        ),
      me: () => Effect.service(CurrentUser),
      signIn: ({ payload }) => users.signIn(payload),
      signUp: ({ payload }) => users.signUp(payload),
    });
  })
);
