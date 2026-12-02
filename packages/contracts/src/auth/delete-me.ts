import { Schema } from "effect";

import { CurrentPassword } from "#/auth/sign-in.ts";

/** What a User sends to delete themselves: their password, typed again. */
export const DeleteMeInput = Schema.Struct({ password: CurrentPassword });

/** The password typed to delete oneself is not the User's: nothing changed. */
export const WrongPassword = Schema.TaggedStruct("WrongPassword", {});
