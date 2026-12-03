import { Schema } from "effect";

/**
 * The password typed again to confirm an action (deleting oneself, a Data
 * export) is not the User's: nothing changed.
 */
export const WrongPassword = Schema.TaggedStruct("WrongPassword", {});
