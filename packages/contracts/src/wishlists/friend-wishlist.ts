import { Schema } from "effect";

/**
 * Who reserved a Wish, their comment, and whether the caller made it. Only a
 * Friend of the Owner ever receives one, never the Owner.
 */
export const FriendReservation = Schema.Struct({
  comment: Schema.NullOr(Schema.String),
  isMine: Schema.Boolean,
  reserver: Schema.Struct({ displayName: Schema.String, id: Schema.String }),
});

/**
 * A Wish as a Friend of its Owner sees it: the Owner's content, and its
 * Reservation, `null` while nobody has reserved it.
 */
export class FriendWish extends Schema.Class<
  FriendWish,
  { readonly brand: unique symbol }
>("FriendWish")({
  contentUpdatedAt: Schema.DateTimeUtcFromDate,
  createdAt: Schema.DateTimeUtcFromDate,
  id: Schema.String,
  imageUrl: Schema.NullOr(Schema.String),
  note: Schema.NullOr(Schema.String),
  price: Schema.NullOr(Schema.Finite),
  reservation: Schema.NullOr(FriendReservation),
  title: Schema.String,
  url: Schema.NullOr(Schema.String),
}) {}

/**
 * A Friend's Wishlist: its Owner, and the Wishlist with its live,
 * non-archived Wishes, newest first; `wishlist` is `null` while the Friend has
 * no live Wishlist.
 */
export const FriendWishlist = Schema.Struct({
  owner: Schema.Struct({ displayName: Schema.String, id: Schema.String }),
  wishlist: Schema.NullOr(
    Schema.Struct({
      currency: Schema.String,
      id: Schema.String,
      name: Schema.String,
      wishes: Schema.Array(FriendWish),
    })
  ),
});
