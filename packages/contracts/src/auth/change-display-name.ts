import { Schema } from "effect";

import { DisplayName } from "#/auth/sign-up.ts";

/**
 * A new display name for the signed-in User, under Sign-up's rules. A plain
 * struct, not a class: a client sends it as an object literal.
 */
export const ChangeDisplayName = Schema.Struct({ displayName: DisplayName });
