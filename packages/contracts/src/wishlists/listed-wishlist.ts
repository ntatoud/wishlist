import { Schema } from "effect";

import { Wishlist } from "#/wishlists/wishlist.ts";

/**
 * A Wishlist in a list of the caller's: `isPast` once its event date is before
 * today, today being the server's date in UTC. One dated today is upcoming.
 * `wishCount` counts its live Wishes, neither deleted nor archived, never a
 * Secret Wish.
 */
export class ListedWishlist extends Schema.Class<
  ListedWishlist,
  { readonly brand: unique symbol }
>("ListedWishlist")({
  ...Wishlist.fields,
  isPast: Schema.Boolean,
  wishCount: Schema.Int,
}) {}
