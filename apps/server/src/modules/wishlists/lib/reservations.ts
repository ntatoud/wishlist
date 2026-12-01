import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";

import {
  OwnWish,
  ReservationNotFound,
  WishAlreadyReserved,
  WishArchived,
} from "@wishlist/contracts/wishlists/reservation";
import type { MyReservation } from "@wishlist/contracts/wishlists/reservation";
import { ReservationStillLive } from "@wishlist/contracts/wishlists/reserved";
import type {
  ReservedGroup,
  ReservedWishState,
} from "@wishlist/contracts/wishlists/reserved";
import { WishNotFound } from "@wishlist/contracts/wishlists/wish";

import { inTransaction } from "#/modules/database/index.ts";
import { Friends } from "#/modules/friends/index.ts";
import { makeReservationQueries } from "#/modules/wishlists/lib/reservation-queries.ts";

type Reservation = typeof MyReservation.Type;

type State = typeof ReservedWishState.Type;

type ReservedRow = Effect.Success<
  ReturnType<Effect.Success<typeof makeReservationQueries>["reservedBy"]>
>[number];

/** Where a reserved Wish stands; a deleted Wish wins over its deleted Wishlist. */
const stateOf = ({
  archiveReason,
  wishDeleted,
  wishlistDeleted,
  wishlistName,
}: ReservedRow): State => {
  if (wishDeleted) {
    return { _tag: "WishDeleted" };
  }

  if (wishlistDeleted) {
    return { _tag: "WishlistDeleted", wishlistName };
  }

  return archiveReason === null
    ? { _tag: "Active" }
    : { _tag: "Archived", reason: archiveReason };
};

/**
 * The rows of a User's Reservations, in their order, as groups: one per
 * Owner.
 */
const groupByOwner = (
  rows: readonly ReservedRow[]
): (typeof ReservedGroup.Type)[] => {
  const groups = new Map<string, typeof ReservedGroup.Type>();

  for (const row of rows) {
    const group = groups.get(row.ownerId) ?? {
      owner: {
        displayName: row.ownerDisplayName,
        handle: row.ownerHandle,
        id: row.ownerId,
      },
      reservations: [],
    };

    groups.set(row.ownerId, {
      ...group,
      reservations: [
        ...group.reservations,
        {
          comment: row.comment,
          currency: row.currency,
          note: row.note,
          price: row.price,
          state: stateOf(row),
          title: row.title,
          updatedSinceReserved: row.updatedSinceReserved,
          url: row.url,
          wishId: row.wishId,
        },
      ],
    });
  }

  return [...groups.values()];
};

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
    readonly reserved: (
      userId: string
    ) => Effect.Effect<readonly (typeof ReservedGroup.Type)[]>;
    readonly dismiss: (
      userId: string,
      wishId: string
    ) => Effect.Effect<
      void,
      typeof ReservationNotFound.Type | typeof ReservationStillLive.Type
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
       * `OwnWish`. With `hold`, the Friendship stays held until the
       * transaction ends.
       */
      const friendWish = Effect.fn(function* friendWish(
        userId: string,
        wishId: string,
        hold?: boolean
      ) {
        const areFriends =
          hold === true ? friends.holdFriendship : friends.areFriends;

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
      const reserve = Effect.fn("Reservations.reserve")(function* reserve(
        userId: string,
        wishId: string,
        comment: string | null
      ) {
        const wish = yield* friendWish(userId, wishId, true);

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
      }, inTransaction(sql));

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

      const reserved = Effect.fn("Reservations.reserved")(function* reserved(
        userId: string
      ) {
        return groupByOwner(yield* queries.reservedBy(userId));
      });

      // Only the trace of a deleted Wish or Wishlist is dismissed: a live
      // Reservation is cancelled, and an archived one waits for a restore.
      const dismiss = Effect.fn("Reservations.dismiss")(function* dismiss(
        userId: string,
        wishId: string
      ) {
        const reservation = yield* queries
          .reservationOf({ userId, wishId })
          .pipe(
            Effect.flatMap(
              Effect.fromOption(() => ReservationNotFound.make({}))
            )
          );

        if (!reservation.gone) {
          return yield* Effect.fail(ReservationStillLive.make({}));
        }

        return yield* queries.remove({ userId, wishId }).pipe(Effect.asVoid);
      });

      return Reservations.of({
        cancel,
        dismiss,
        editComment,
        reserve,
        reserved,
      });
    })
  ).pipe(Layer.provide(Friends.layer));
}
