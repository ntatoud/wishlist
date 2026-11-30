import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { Wishlists } from "#/modules/wishlists/lib/service.ts";
import { Wishes } from "#/modules/wishlists/lib/wishes.ts";

export const WishlistsHandlers = HttpApiBuilder.group(
  Api,
  "wishlists",
  Effect.fn(function* WishlistsHandlers(handlers) {
    const wishlists = yield* Wishlists;
    const wishes = yield* Wishes;

    // Every handler acts as the signed-in User, on their own Wishlists and
    // Wishes only.
    return handlers.handleAll({
      addWish: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishes.add(ownerId, params.id, payload)
        ),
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
      deleteWish: ({ params }) =>
        CurrentUser.use(({ id: ownerId }) => wishes.delete(ownerId, params.id)),
      editWish: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishes.edit(ownerId, params.id, payload)
        ),
      mine: () => CurrentUser.use(({ id }) => wishlists.mine(id)),
      rename: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishlists.rename(ownerId, params.id, payload.name)
        ),
      wishes: ({ params }) =>
        CurrentUser.use(({ id: ownerId }) => wishes.live(ownerId, params.id)),
    });
  })
);
