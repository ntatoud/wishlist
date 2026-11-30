import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { Wishlists } from "#/modules/wishlists/lib/service.ts";

export const WishlistsHandlers = HttpApiBuilder.group(
  Api,
  "wishlists",
  Effect.fn(function* WishlistsHandlers(handlers) {
    const wishlists = yield* Wishlists;

    // Every handler acts as the signed-in User, on their own Wishlists only.
    return handlers.handleAll({
      changeCurrency: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishlists.changeCurrency(ownerId, params.id, payload.currency)
        ),
      create: ({ payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishlists.create(ownerId, payload)
        ),
      delete: ({ params }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishlists.delete(ownerId, params.id)
        ),
      mine: () => CurrentUser.use(({ id }) => wishlists.mine(id)),
      rename: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishlists.rename(ownerId, params.id, payload.name)
        ),
    });
  })
);
