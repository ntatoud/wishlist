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
    const owner = Effect.map(Effect.service(CurrentUser), ({ id }) => id);

    return handlers.handleAll({
      changeCurrency: ({ params, payload }) =>
        Effect.flatMap(owner, (ownerId) =>
          wishlists.changeCurrency(ownerId, params.id, payload.currency)
        ),
      create: ({ payload }) =>
        Effect.flatMap(owner, (ownerId) => wishlists.create(ownerId, payload)),
      delete: ({ params }) =>
        Effect.flatMap(owner, (ownerId) =>
          wishlists.delete(ownerId, params.id)
        ),
      mine: () => Effect.flatMap(owner, wishlists.mine),
      rename: ({ params, payload }) =>
        Effect.flatMap(owner, (ownerId) =>
          wishlists.rename(ownerId, params.id, payload.name)
        ),
    });
  })
);
