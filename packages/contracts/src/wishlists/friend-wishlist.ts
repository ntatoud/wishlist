import { Schema } from "effect";

import { OwnedWish } from "#/wishlists/wish.ts";

/**
 * Who reserved a Wish, their comment, and whether the caller made it. Only a
 * Friend of the Owner ever receives one, never the Owner.
 * `updatedSinceReserved` is set on the caller's own Reservation once the
 * Owner changed the Wish's content after it; always false on another's.
 */
export const FriendReservation = Schema.Struct({
  comment: Schema.NullOr(Schema.String),
  isMine: Schema.Boolean,
  reserver: Schema.Struct({ displayName: Schema.String, id: Schema.String }),
  updatedSinceReserved: Schema.Boolean,
});

/**
 * A Wish as a Friend of its Owner sees it: what its Owner sees, and its
 * Reservation, `null` while nobody has reserved it.
 */
export class FriendWish extends Schema.Class<
  FriendWish,
  { readonly brand: unique symbol }
>("FriendWish")({
  ...OwnedWish.fields,
  reservation: Schema.NullOr(FriendReservation),
}) {}

/**
 * A Friend's Wishlist: its Owner, and the Wishlist with its live,
 * non-archived Wishes, newest first; `wishlist` is `null` while the Friend has
 * no live Wishlist.
 */
export const FriendWishlist = Schema.Struct({
  owner: Schema.Struct({
    displayName: Schema.String,
    handle: Schema.String,
    id: Schema.String,
  }),
  wishlist: Schema.NullOr(
    Schema.Struct({
      currency: Schema.String,
      id: Schema.String,
      name: Schema.String,
      wishes: Schema.Array(FriendWish),
    })
  ),
});
