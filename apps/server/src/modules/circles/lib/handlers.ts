import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { Circles } from "#/modules/circles/lib/service.ts";

export const CirclesHandlers = HttpApiBuilder.group(
  Api,
  "circles",
  Effect.fn(function* CirclesHandlers(handlers) {
    const circles = yield* Circles;

    return handlers.handleAll({
      create: ({ payload }) =>
        CurrentUser.use(({ id }) => circles.create(id, payload.name)),
      delete: ({ params }) =>
        CurrentUser.use(({ id }) => circles.delete(id, params.id)),
      list: () => CurrentUser.use(({ id }) => circles.list(id)),
      rename: ({ params, payload }) =>
        CurrentUser.use(({ id }) =>
          circles.rename(id, params.id, payload.name)
        ),
    });
  })
);
