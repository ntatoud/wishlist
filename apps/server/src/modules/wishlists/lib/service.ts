import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";

import { CircleNotFound } from "@wishlist/contracts/circles/circle";
import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import type { Audience } from "@wishlist/contracts/wishlists/audience";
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
import { makeAudienceQueries } from "#/modules/wishlists/lib/audience-queries.ts";
import { todayUtc } from "#/modules/wishlists/lib/order.ts";
import { makeWishlistQueries } from "#/modules/wishlists/lib/queries.ts";
import type { WishlistChanges } from "#/modules/wishlists/lib/queries.ts";

type NotFound = typeof WishlistNotFound.Type;

/** A Some named a Circle or a User that is not the Owner's. */
type AudienceRefused = typeof CircleNotFound.Type | typeof FriendNotFound.Type;

const found = Effect.fromOption(() => WishlistNotFound.make({}));

/**
 * The ids a Some names in `key`, each once, or none for another kind. A UUID
 * may come in either letter case; Postgres compares them without it.
 */
const distinctIds = (
  audience: typeof Audience.Type,
  key: "circleIds" | "friendIds"
) =>
  audience.kind === "some"
    ? [...new Set(audience[key].map((id) => id.toLowerCase()))]
    : [];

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
    ) => Effect.Effect<
      Wishlist,
      typeof WishlistLimitReached.Type | AudienceRefused
    >;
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
    readonly setAudience: (
      ownerId: string,
      id: string,
      audience: typeof Audience.Type
    ) => Effect.Effect<Wishlist, NotFound | AudienceRefused>;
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
      const audiences = yield* makeAudienceQueries;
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

      const update = (
        ownerId: string,
        id: string,
        changes: typeof WishlistChanges.Type
      ) => queries.update({ id, ownerId }, changes).pipe(Effect.flatMap(found));

      // The kind, and the Circles and Friends a Some names, each the Owner's
      // and locked `for share`, or none for another kind. Taken before any
      // Wishlist's lock: a Circle's delete or a Friendship's end locks them
      // first, then the Wishlist, from the trigger (ADR 0010).
      const lockMembers = Effect.fn("Wishlists.lockMembers")(
        function* lockMembers(ownerId: string, audience: typeof Audience.Type) {
          const circleIds = distinctIds(audience, "circleIds");
          const friendIds = distinctIds(audience, "friendIds");

          if (
            (yield* audiences.countLockedCircles(ownerId, circleIds)) <
            circleIds.length
          ) {
            return yield* Effect.fail(CircleNotFound.make({}));
          }

          if (
            (yield* audiences.countLockedFriends(ownerId, friendIds)) <
            friendIds.length
          ) {
            return yield* Effect.fail(FriendNotFound.make({}));
          }

          return { circleIds, friendIds, kind: audience.kind };
        }
      );

      // Writes the members, then the kind, and returns the Wishlist. The kind
      // goes last: a Some read before its rows would name nobody.
      const writeAudience = (
        ownerId: string,
        wishlistId: string,
        { kind, ...members }: Effect.Success<ReturnType<typeof lockMembers>>
      ) =>
        audiences
          .replace({ ...members, wishlistId })
          .pipe(
            Effect.andThen(update(ownerId, wishlistId, { audience: kind }))
          );

      // Up to WISHLIST_LIMIT live Wishlists per User; a deleted one does not
      // count. The Owner's lock makes two racing creates count in turn.
      const create = Effect.fn("Wishlists.create")(function* create(
        ownerId: string,
        { audience, ...input }: typeof NewWishlist.Type
      ) {
        const members =
          audience === undefined
            ? undefined
            : yield* lockMembers(ownerId, audience);

        yield* queries.lockOwner(ownerId);

        if ((yield* queries.countOf(ownerId)) >= WISHLIST_LIMIT) {
          return yield* Effect.fail(WishlistLimitReached.make({}));
        }

        const created = yield* queries.insert({ ...input, ownerId });

        if (members === undefined) {
          return created;
        }

        // The Wishlist was just inserted: not finding it is a defect.
        return yield* writeAudience(ownerId, created.id, members).pipe(
          Effect.catchTag("WishlistNotFound", Effect.die)
        );
      }, inTransaction(sql));

      const setAudience = Effect.fn("Wishlists.setAudience")(
        function* setAudience(
          ownerId: string,
          id: string,
          audience: typeof Audience.Type
        ) {
          const members = yield* lockMembers(ownerId, audience);

          // The rows the change clears, before the Wishlist: the order a
          // delete of one of them takes, then its trigger (ADR 0010).
          yield* audiences.lockRows(id);

          if (!(yield* queries.lockOwned({ id, ownerId }))) {
            return yield* Effect.fail(WishlistNotFound.make({}));
          }

          return yield* writeAudience(ownerId, id, members);
        },
        inTransaction(sql)
      );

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
        setAudience,
        setEventDate: (ownerId, id, eventDate) =>
          update(ownerId, id, { eventDate }).pipe(
            Effect.withSpan("Wishlists.setEventDate")
          ),
      });
    })
  );
}
