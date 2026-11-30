import { Schema } from "effect";

/** Sign-up refused: a User already has this email, in any letter case. */
// oxlint-disable-next-line unicorn/throw-new-error -- a class factory, not a throw
export class EmailAlreadyUsed extends Schema.TaggedError<
  EmailAlreadyUsed,
  { readonly brand: unique symbol }
>()("EmailAlreadyUsed", {}) {}
