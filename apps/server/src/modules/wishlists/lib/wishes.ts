import { Context, Effect, Layer } from "effect";

import { WishNotFound } from "@wishlist/contracts/wishlists/wish";
import type { OwnedWish, WishInput } from "@wishlist/contracts/wishlists/wish";
import { WishlistNotFound } from "@wishlist/contracts/wishlists/wishlist";

import { makeWishQueries } from "#/modules/wishlists/lib/wish-queries.ts";

type WishlistMissing = typeof WishlistNotFound.Type;

type WishMissing = typeof WishNotFound.Type;

const wishFound = Effect.fromOption(() => WishNotFound.make({}));

const wishlistFound = Effect.fromOption(() => WishlistNotFound.make({}));

/**
 * The Wishes of their Owner. Every action takes the Owner's id and touches
 * only Wishes of their live Wishlists: another User's is not found.
 */
export class Wishes extends Context.Service<
  Wishes,
  {
    readonly live: (
      ownerId: string,
      wishlistId: string
    ) => Effect.Effect<readonly OwnedWish[], WishlistMissing>;
    readonly add: (
      ownerId: string,
      wishlistId: string,
      input: typeof WishInput.Type
    ) => Effect.Effect<OwnedWish, WishlistMissing>;
    readonly edit: (
      ownerId: string,
      id: string,
      input: typeof WishInput.Type
    ) => Effect.Effect<OwnedWish, WishMissing>;
    readonly delete: (
      ownerId: string,
      id: string
    ) => Effect.Effect<void, WishMissing>;
  }
>()("@wishlist/server/wishlists/Wishes") {
  static readonly layer = Layer.effect(
    Wishes,
    Effect.gen(function* layer() {
      const queries = yield* makeWishQueries;

      const ownedWishlist = (ownerId: string, id: string) =>
        queries
          .ownedWishlist({ id, ownerId })
          .pipe(Effect.flatMap(wishlistFound));

      return Wishes.of({
        add: (ownerId, wishlistId, input) =>
          ownedWishlist(ownerId, wishlistId).pipe(
            Effect.flatMap(() => queries.insert(wishlistId, input)),
            Effect.withSpan("Wishes.add")
          ),
        delete: (ownerId, id) =>
          queries
            .softDelete({ id, ownerId })
            .pipe(
              Effect.flatMap(wishFound),
              Effect.asVoid,
              Effect.withSpan("Wishes.delete")
            ),
        edit: (ownerId, id, input) =>
          queries
            .update({ id, ownerId }, input)
            .pipe(Effect.flatMap(wishFound), Effect.withSpan("Wishes.edit")),
        live: (ownerId, wishlistId) =>
          ownedWishlist(ownerId, wishlistId).pipe(
            Effect.flatMap(() => queries.liveOf(wishlistId)),
            Effect.withSpan("Wishes.live")
          ),
      });
    })
  );
}
