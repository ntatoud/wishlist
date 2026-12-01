import { Schema } from "effect";

import { Handle } from "#/users/handle.ts";

/**
 * A new Handle for the signed-in User, under Sign-up's rules. A plain struct,
 * not a class: a client sends it as an object literal.
 */
export const ChangeHandle = Schema.Struct({ handle: Handle });
