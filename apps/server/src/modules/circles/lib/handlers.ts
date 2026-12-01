import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { Circles } from "#/modules/circles/lib/service.ts";

/** Runs `run` as the signed-in User, the Owner of the Circles it touches. */
const asOwner = <A, E, R>(run: (id: string) => Effect.Effect<A, E, R>) =>
  CurrentUser.use(({ id }) => run(id));

export const CirclesHandlers = HttpApiBuilder.group(
  Api,
  "circles",
  Effect.fn(function* CirclesHandlers(handlers) {
    const circles = yield* Circles;

    return handlers.handleAll({
      create: ({ payload }) =>
        asOwner((id) => circles.create(id, payload.name)),
      delete: ({ params }) => asOwner((id) => circles.delete(id, params.id)),
      list: () => asOwner((id) => circles.list(id)),
      rename: ({ params, payload }) =>
        asOwner((id) => circles.rename(id, params.id, payload.name)),
    });
  })
);
