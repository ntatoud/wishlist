import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";

import type { ListedWishlist } from "@wishlist/contracts/wishlists/listed-wishlist";
import {
  WISHLIST_LIMIT,
  WishlistLimitReached,
  WishlistNotFound,
} from "@wishlist/contracts/wishlists/wishlist";
import type {
  NewWishlist,
  Wishlist,
} from "@wishlist/contracts/wishlists/wishlist";

import { inTransaction } from "#/modules/database/index.ts";
import { todayUtc } from "#/modules/wishlists/lib/order.ts";
import { makeWishlistQueries } from "#/modules/wishlists/lib/queries.ts";
import type { WishlistChanges } from "#/modules/wishlists/lib/queries.ts";

type NotFound = typeof WishlistNotFound.Type;

const found = Effect.fromOption(() => WishlistNotFound.make({}));

/**
 * The Wishlists of their Owner. Every action takes the Owner's id and touches
 * only their live Wishlists: another User's, or a deleted one, is not found.
 */
export class Wishlists extends Context.Service<
  Wishlists,
  {
    readonly list: (
      ownerId: string
    ) => Effect.Effect<readonly ListedWishlist[]>;
    readonly mine: (ownerId: string) => Effect.Effect<Wishlist | null>;
    readonly create: (
      ownerId: string,
      input: typeof NewWishlist.Type
    ) => Effect.Effect<Wishlist, typeof WishlistLimitReached.Type>;
    readonly rename: (
      ownerId: string,
      id: string,
      name: string
    ) => Effect.Effect<Wishlist, NotFound>;
    readonly changeCurrency: (
      ownerId: string,
      id: string,
      currency: string
    ) => Effect.Effect<Wishlist, NotFound>;
    readonly setEventDate: (
      ownerId: string,
      id: string,
      eventDate: string | null
    ) => Effect.Effect<Wishlist, NotFound>;
    readonly delete: (
      ownerId: string,
      id: string
    ) => Effect.Effect<void, NotFound>;
  }
>()("@wishlist/server/wishlists/Wishlists") {
  static readonly layer = Layer.effect(
    Wishlists,
    Effect.gen(function* layer() {
      const queries = yield* makeWishlistQueries;
      const sql = yield* SqlClient.SqlClient;

      const firstOf = (ownerId: string) =>
        todayUtc.pipe(
          Effect.flatMap((on) => queries.firstOf({ ownerId, today: on }))
        );

      // Until the web moves to the list: the first Wishlist in its order.
      const mine = (ownerId: string) =>
        firstOf(ownerId).pipe(
          Effect.map(Option.getOrNull),
          Effect.withSpan("Wishlists.mine")
        );

      const list = (ownerId: string) =>
        todayUtc.pipe(
          Effect.flatMap((on) => queries.listOf({ ownerId, today: on })),
          Effect.withSpan("Wishlists.list")
        );

      // Up to WISHLIST_LIMIT live Wishlists per User; a deleted one does not
      // count. The Owner's lock makes two racing creates count in turn.
      const create = Effect.fn("Wishlists.create")(function* create(
        ownerId: string,
        input: typeof NewWishlist.Type
      ) {
        yield* queries.lockOwner(ownerId);

        if ((yield* queries.countOf(ownerId)) >= WISHLIST_LIMIT) {
          return yield* Effect.fail(WishlistLimitReached.make({}));
        }

        return yield* queries.insert({ ...input, ownerId });
      }, inTransaction(sql));

      const update = (
        ownerId: string,
        id: string,
        changes: typeof WishlistChanges.Type
      ) => queries.update({ id, ownerId }, changes).pipe(Effect.flatMap(found));

      return Wishlists.of({
        changeCurrency: (ownerId, id, currency) =>
          update(ownerId, id, { currency }).pipe(
            Effect.withSpan("Wishlists.changeCurrency")
          ),
        create,
        delete: (ownerId, id) =>
          queries
            .softDelete({ id, ownerId })
            .pipe(
              Effect.flatMap(found),
              Effect.asVoid,
              Effect.withSpan("Wishlists.delete")
            ),
        list,
        mine,
        rename: (ownerId, id, name) =>
          update(ownerId, id, { name }).pipe(
            Effect.withSpan("Wishlists.rename")
          ),
        setEventDate: (ownerId, id, eventDate) =>
          update(ownerId, id, { eventDate }).pipe(
            Effect.withSpan("Wishlists.setEventDate")
          ),
      });
    })
  );
}
