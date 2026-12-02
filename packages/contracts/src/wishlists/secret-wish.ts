import { Schema } from "effect";

import { WishInput } from "#/wishlists/wish.ts";

/**
 * What a Friend writes of a Secret Wish: a Wish's fields, its note being the
 * Friend's words. On adding, `reserve` says whether they give it themselves
 * ("I'm giving it", the default) or leave it free for another Friend ("Just
 * so you know"). An edit ignores `reserve`.
 */
export const SecretWishInput = Schema.Struct({
  ...WishInput.fields,
  reserve: Schema.optionalKey(Schema.Boolean),
});

/**
 * Another Friend holds the Secret Wish's Reservation: its creator cannot
 * delete it until they cancel.
 */
export const SecretWishReserved = Schema.TaggedStruct("SecretWishReserved", {});
