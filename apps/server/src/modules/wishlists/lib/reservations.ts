import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";

import {
  OwnWish,
  ReservationNotFound,
  WishAlreadyReserved,
  WishArchived,
} from "@wishlist/contracts/wishlists/reservation";
import type { MyReservation } from "@wishlist/contracts/wishlists/reservation";
import { WishNotFound } from "@wishlist/contracts/wishlists/wish";

import { Friends } from "#/modules/friends/index.ts";
import { makeReservationQueries } from "#/modules/wishlists/lib/reservation-queries.ts";

type Reservation = typeof MyReservation.Type;

/** The comment as kept: trimmed by the contract, and empty is none. */
const kept = (comment: string | null) =>
  comment === null || comment === "" ? null : comment;

/**
 * A Friend's Reservations of the Wishes of their Friends. A Wish that is not
 * a Friend's live Wish is not found, whoever owns it; only the author of a
 * Reservation edits or cancels it.
 */
export class Reservations extends Context.Service<
  Reservations,
  {
    readonly reserve: (
      userId: string,
      wishId: string,
      comment: string | null
    ) => Effect.Effect<
      Reservation,
      | typeof WishNotFound.Type
      | typeof OwnWish.Type
      | typeof WishArchived.Type
      | typeof WishAlreadyReserved.Type
    >;
    readonly editComment: (
      userId: string,
      wishId: string,
      comment: string | null
    ) => Effect.Effect<
      Reservation,
      typeof WishNotFound.Type | typeof ReservationNotFound.Type
    >;
    readonly cancel: (
      userId: string,
      wishId: string
    ) => Effect.Effect<
      void,
      | typeof WishNotFound.Type
      | typeof ReservationNotFound.Type
      | typeof WishArchived.Type
    >;
  }
>()("@wishlist/server/wishlists/Reservations") {
  static readonly layer = Layer.effect(
    Reservations,
    Effect.gen(function* layer() {
      const queries = yield* makeReservationQueries;
      const friends = yield* Friends;
      const sql = yield* SqlClient.SqlClient;

      /**
       * The live Wish `wishId` of a Friend of `userId`; the Owner's own is
       * `OwnWish`. `areFriends` checks the Friendship.
       */
      const friendWish = Effect.fn(function* friendWish(
        userId: string,
        wishId: string,
        areFriends: typeof friends.areFriends = friends.areFriends
      ) {
        const wish = yield* queries
          .liveWish(wishId)
          .pipe(Effect.flatMap(Effect.fromOption(() => WishNotFound.make({}))));

        if (wish.ownerId === userId) {
          return yield* Effect.fail(OwnWish.make({}));
        }

        if (!(yield* areFriends(userId, wish.ownerId))) {
          return yield* Effect.fail(WishNotFound.make({}));
        }

        return wish;
      });

      /** As `friendWish`, but the Owner's own is not found: they reserved nothing. */
      const reservedWish = (userId: string, wishId: string) =>
        friendWish(userId, wishId).pipe(
          Effect.catchTag("OwnWish", () => Effect.fail(WishNotFound.make({}))),
          Effect.filterOrFail(
            ({ reserverId }) => reserverId === userId,
            () => ReservationNotFound.make({})
          )
        );

      // The Friendship is held until the insert commits: a removal racing it
      // waits, then deletes the new Reservation along with the others.
      const reserve = Effect.fn("Reservations.reserve")(
        function* reserve(
          userId: string,
          wishId: string,
          comment: string | null
        ) {
          const wish = yield* friendWish(
            userId,
            wishId,
            friends.holdFriendship
          );

          if (wish.archived) {
            return yield* Effect.fail(WishArchived.make({}));
          }

          const inserted = yield* queries.insert({
            comment: kept(comment),
            userId,
            wishId,
          });

          return yield* Effect.fromOption(inserted, () =>
            WishAlreadyReserved.make({})
          );
        },
        (effect) =>
          sql
            .withTransaction(effect)
            .pipe(Effect.catchTag("SqlError", Effect.die))
      );

      const editComment = Effect.fn("Reservations.editComment")(
        function* editComment(
          userId: string,
          wishId: string,
          comment: string | null
        ) {
          yield* reservedWish(userId, wishId);

          const updated = yield* queries.updateComment({
            comment: kept(comment),
            userId,
            wishId,
          });

          return yield* Effect.fromOption(updated, () =>
            ReservationNotFound.make({})
          );
        }
      );

      const cancel = Effect.fn("Reservations.cancel")(function* cancel(
        userId: string,
        wishId: string
      ) {
        const wish = yield* reservedWish(userId, wishId);

        if (wish.archived) {
          return yield* Effect.fail(WishArchived.make({}));
        }

        return yield* queries
          .remove({ userId, wishId })
          .pipe(
            Effect.flatMap(
              Effect.fromOption(() => ReservationNotFound.make({}))
            ),
            Effect.asVoid
          );
      });

      return Reservations.of({ cancel, editComment, reserve });
    })
  ).pipe(Layer.provide(Friends.layer));
}
