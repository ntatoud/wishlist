import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "@wishlist/contracts/api";
import { CurrentUser } from "@wishlist/contracts/auth/current-user";

import { FriendWishlists } from "#/modules/wishlists/lib/friend-wishlists.ts";
import { Reservations } from "#/modules/wishlists/lib/reservations.ts";
import { Wishlists } from "#/modules/wishlists/lib/service.ts";
import { Wishes } from "#/modules/wishlists/lib/wishes.ts";

export const WishlistsHandlers = HttpApiBuilder.group(
  Api,
  "wishlists",
  Effect.fn(function* WishlistsHandlers(handlers) {
    const wishlists = yield* Wishlists;
    const wishes = yield* Wishes;
    const friendWishlists = yield* FriendWishlists;
    const reservations = yield* Reservations;

    // Every handler acts as the signed-in User, on their own Wishlists and
    // Wishes only, but `friendWishlist` and the Reservations, which act on a
    // Friend's.
    return handlers.handleAll({
      addWish: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishes.add(ownerId, params.id, payload)
        ),
      cancelReservation: ({ params }) =>
        CurrentUser.use(({ id }) => reservations.cancel(id, params.id)),
      archiveWish: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishes.archive(ownerId, params.id, payload.reason)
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
      dismissReservation: ({ params }) =>
        CurrentUser.use(({ id }) => reservations.dismiss(id, params.id)),
      editReservation: ({ params, payload }) =>
        CurrentUser.use(({ id }) =>
          reservations.editComment(id, params.id, payload.comment)
        ),
      editWish: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishes.edit(ownerId, params.id, payload)
        ),
      friendWishlist: ({ params }) =>
        CurrentUser.use(({ id }) => friendWishlists.read(id, params.handle)),
      history: ({ params }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishes.archived(ownerId, params.id)
        ),
      mine: () => CurrentUser.use(({ id }) => wishlists.mine(id)),
      rename: ({ params, payload }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishlists.rename(ownerId, params.id, payload.name)
        ),
      reserved: () => CurrentUser.use(({ id }) => reservations.reserved(id)),
      reserveWish: ({ params, payload }) =>
        CurrentUser.use(({ id }) =>
          reservations.reserve(id, params.id, payload.comment)
        ),
      restoreWish: ({ params }) =>
        CurrentUser.use(({ id: ownerId }) =>
          wishes.restore(ownerId, params.id)
        ),
      wishes: ({ params }) =>
        CurrentUser.use(({ id: ownerId }) => wishes.live(ownerId, params.id)),
    });
  })
);
