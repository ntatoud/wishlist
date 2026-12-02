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
}: ReservedRow): State => {
  if (wishDeleted) {
    return { _tag: "WishDeleted" };
  }

  if (wishlistDeleted) {
    return { _tag: "WishlistDeleted" };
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
          wishlistName: row.wishlistName,
        },
      ],
    });
  }

  return [...groups.values()];
};

/** The comment as kept: trimmed by the contract, and empty is none. */
const kept = (comment: string | null) =>
  comment === null || comment === "" ? null : comment;

type Queries = Effect.Success<typeof makeReservationQueries>;

interface Deps {
  readonly queries: Queries;
  readonly friends: Friends["Service"];
}

/**
 * The live Wish `wishId` of a Friend of `userId`, seen or not; the Owner's
 * own is `OwnWish`. With `hold`, the Friendship stays held until the
 * transaction ends.
 */
const friendWish = Effect.fn(function* friendWish(
  { friends, queries }: Deps,
  userId: string,
  wishId: string,
  hold?: boolean
) {
  const areFriends =
    hold === true ? friends.holdFriendship : friends.areFriends;

  const wish = yield* queries
    .liveWish({ userId, wishId })
    .pipe(Effect.flatMap(Effect.fromOption(() => WishNotFound.make({}))));

  if (wish.ownerId === userId) {
    return yield* Effect.fail(OwnWish.make({}));
  }

  if (!(yield* areFriends(userId, wish.ownerId))) {
    return yield* Effect.fail(WishNotFound.make({}));
  }

  return wish;
});

/**
 * Only a Wish whose Wishlist's Audience holds the caller: any other is not
 * found, as if it did not exist.
 */
const inSight = <A extends { readonly seen: boolean }, E, R>(
  wish: Effect.Effect<A, E, R>
) =>
  Effect.filterOrFail(
    wish,
    ({ seen }) => seen,
    () => WishNotFound.make({})
  );

/**
 * As `friendWish`, but the Owner's own is not found: they reserved nothing.
 * The reserver keeps it after losing sight of its Wishlist.
 */
const reservedWish = (deps: Deps, userId: string, wishId: string) =>
  friendWish(deps, userId, wishId).pipe(
    Effect.catchTag("OwnWish", () => Effect.fail(WishNotFound.make({}))),
    Effect.filterOrFail(
      ({ reserverId }) => reserverId === userId,
      () => ReservationNotFound.make({})
    )
  );

// The Friendship is held until the insert commits: a removal racing it
// waits, then deletes the new Reservation along with the others.
const reserve = Effect.fn("Reservations.reserve")(function* reserve(
  deps: Deps,
  userId: string,
  wishId: string,
  comment: string | null
) {
  const wish = yield* friendWish(deps, userId, wishId, true).pipe(inSight);

  if (wish.archived) {
    return yield* Effect.fail(WishArchived.make({}));
  }

  const inserted = yield* deps.queries.insert({
    comment: kept(comment),
    userId,
    wishId,
  });

  return yield* Effect.fromOption(inserted, () => WishAlreadyReserved.make({}));
});

const editComment = Effect.fn("Reservations.editComment")(function* editComment(
  deps: Deps,
  userId: string,
  wishId: string,
  comment: string | null
) {
  yield* reservedWish(deps, userId, wishId).pipe(inSight);

  const updated = yield* deps.queries.updateComment({
    comment: kept(comment),
    userId,
    wishId,
  });

  return yield* Effect.fromOption(updated, () => ReservationNotFound.make({}));
});

const cancel = Effect.fn("Reservations.cancel")(function* cancel(
  deps: Deps,
  userId: string,
  wishId: string
) {
  const wish = yield* reservedWish(deps, userId, wishId);

  if (wish.archived) {
    return yield* Effect.fail(WishArchived.make({}));
  }

  return yield* deps.queries
    .remove({ userId, wishId })
    .pipe(
      Effect.flatMap(Effect.fromOption(() => ReservationNotFound.make({}))),
      Effect.asVoid
    );
});

// Only the trace of a deleted Wish or Wishlist is dismissed: a live
// Reservation is cancelled, and an archived one waits for a restore.
const dismiss = Effect.fn("Reservations.dismiss")(function* dismiss(
  { queries }: Deps,
  userId: string,
  wishId: string
) {
  const reservation = yield* queries
    .reservationOf({ userId, wishId })
    .pipe(
      Effect.flatMap(Effect.fromOption(() => ReservationNotFound.make({})))
    );

  if (!reservation.gone) {
    return yield* Effect.fail(ReservationStillLive.make({}));
  }

  return yield* queries.remove({ userId, wishId }).pipe(Effect.asVoid);
});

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
      const deps = {
        friends: yield* Friends,
        queries: yield* makeReservationQueries,
      };

      const sql = yield* SqlClient.SqlClient;

      return Reservations.of({
        cancel: (userId, wishId) => cancel(deps, userId, wishId),
        dismiss: (userId, wishId) => dismiss(deps, userId, wishId),
        editComment: (userId, wishId, comment) =>
          editComment(deps, userId, wishId, comment),
        reserve: (userId, wishId, comment) =>
          reserve(deps, userId, wishId, comment).pipe(inTransaction(sql)),
        reserved: Effect.fn("Reservations.reserved")(function* reserved(
          userId: string
        ) {
          return groupByOwner(yield* deps.queries.reservedBy(userId));
        }),
      });
    })
  ).pipe(Layer.provide(Friends.layer));
}
