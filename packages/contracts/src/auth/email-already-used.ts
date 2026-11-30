import { Schema } from "effect";

/**
 * Sign-up refused: a User already has this email, in any letter case. A
 * plain tagged struct on the wire, not an error class.
 */
export const EmailAlreadyUsed = Schema.TaggedStruct("EmailAlreadyUsed", {});
