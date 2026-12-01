import { Schema } from "effect";

import { ArchiveReason } from "#/wishlists/archived-wish.ts";

/**
 * Where the Wish of a Reservation stands. Only `Active` can be cancelled; a
 * deleted Wish or Wishlist leaves a trace until the reserver dismisses it.
 */
export const ReservedWishState = Schema.Union([
  Schema.TaggedStruct("Active", {}),
  Schema.TaggedStruct("Archived", { reason: ArchiveReason }),
  Schema.TaggedStruct("WishDeleted", {}),
  Schema.TaggedStruct("WishlistDeleted", { wishlistName: Schema.String }),
]);

/**
 * One of the caller's Reservations, as its author sees it in Reserved: the
 * Wish, the comment, and where the Wish stands. `updatedSinceReserved` is set
 * once the Owner changed the Wish's content after the Reservation.
 */
export const ReservedWish = Schema.Struct({
  comment: Schema.NullOr(Schema.String),
  currency: Schema.String,
  imageUrl: Schema.NullOr(Schema.String),
  note: Schema.NullOr(Schema.String),
  price: Schema.NullOr(Schema.Finite),
  reservedAt: Schema.DateTimeUtcFromDate,
  state: ReservedWishState,
  title: Schema.String,
  updatedSinceReserved: Schema.Boolean,
  url: Schema.NullOr(Schema.String),
  wishId: Schema.String,
});

/** The caller's Reservations on the Wishes of one Owner, newest first. */
export const ReservedGroup = Schema.Struct({
  owner: Schema.Struct({
    displayName: Schema.String,
    handle: Schema.String,
    id: Schema.String,
  }),
  reservations: Schema.Array(ReservedWish),
});

/**
 * The Wish of this Reservation is still on its Wishlist, archived or not:
 * only a Reservation of a deleted Wish or Wishlist can be dismissed.
 */
export const ReservationStillLive = Schema.TaggedStruct(
  "ReservationStillLive",
  {}
);
