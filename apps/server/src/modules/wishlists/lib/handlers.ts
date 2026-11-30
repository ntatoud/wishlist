import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { Wishlists } from "#/modules/wishlists/lib/service.ts";

// Every handler acts as the signed-in User, on their own Wishlists only.
const asOwner = <A, E>(act: (ownerId: string) => Effect.Effect<A, E>) =>
  Effect.service(CurrentUser).pipe(Effect.flatMap(({ id }) => act(id)));

export const WishlistsHandlers = HttpApiBuilder.group(
  Api,
  "wishlists",
  Effect.fn(function* WishlistsHandlers(handlers) {
    const wishlists = yield* Wishlists;

    return handlers.handleAll({
      changeCurrency: ({ params, payload }) =>
        asOwner((ownerId) =>
          wishlists.changeCurrency(ownerId, params.id, payload.currency)
        ),
      create: ({ payload }) =>
        asOwner((ownerId) => wishlists.create(ownerId, payload)),
      delete: ({ params }) =>
        asOwner((ownerId) => wishlists.delete(ownerId, params.id)),
      mine: () => asOwner(wishlists.mine),
      rename: ({ params, payload }) =>
        asOwner((ownerId) =>
          wishlists.rename(ownerId, params.id, payload.name)
        ),
    });
  })
);
