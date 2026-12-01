import { Context, DateTime, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";

import type { ListedWishlist } from "@wishlist/contracts/wishlists/listed-wishlist";
import {
  WishlistLimitReached,
  WishlistNotFound,
} from "@wishlist/contracts/wishlists/wishlist";
import type {
  NewWishlist,
  Wishlist,
} from "@wishlist/contracts/wishlists/wishlist";

import { inTransaction } from "#/modules/database/index.ts";
import { makeWishlistQueries } from "#/modules/wishlists/lib/queries.ts";
import type { WishlistChanges } from "#/modules/wishlists/lib/queries.ts";

type NotFound = typeof WishlistNotFound.Type;

const found = Effect.fromOption(() => WishlistNotFound.make({}));

/** The server's current date in UTC, `YYYY-MM-DD`. */
const today = DateTime.now.pipe(Effect.map(DateTime.formatIsoDateUtc));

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
        today.pipe(
          Effect.flatMap((on) => queries.firstOf({ ownerId, today: on }))
        );

      // Until the web moves to the list: the first Wishlist in its order.
      const mine = (ownerId: string) =>
        firstOf(ownerId).pipe(
          Effect.map(Option.getOrNull),
          Effect.withSpan("Wishlists.mine")
        );

      const list = (ownerId: string) =>
        today.pipe(
          Effect.flatMap((on) => queries.listOf({ ownerId, today: on })),
          Effect.withSpan("Wishlists.list")
        );

      // One live Wishlist per User in V0: the check, not a unique key, holds
      // it, so V1 lifts it here. A deleted Wishlist does not count.
      const create = Effect.fn("Wishlists.create")(function* create(
        ownerId: string,
        input: typeof NewWishlist.Type
      ) {
        yield* queries.lockOwner(ownerId);

        if (Option.isSome(yield* firstOf(ownerId))) {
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
