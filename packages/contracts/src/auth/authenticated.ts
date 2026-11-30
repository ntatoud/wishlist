import { Schema } from "effect";
import { HttpApiMiddleware, HttpApiSchema } from "effect/http-api";

import type { CurrentUser } from "#/auth/current-user.ts";

/**
 * The request has no Session, or one that is no longer valid. A plain tagged
 * struct on the wire, not an error class.
 */
export const SignedOut = Schema.TaggedStruct("SignedOut", {});

/**
 * Only a signed-in User passes: the endpoints behind it answer 401
 * `SignedOut` without a Session, and their handlers get `CurrentUser`.
 */
export class Authenticated extends HttpApiMiddleware.Service<
  Authenticated,
  { provides: CurrentUser }
>()("@wishlist/contracts/auth/Authenticated", {
  error: SignedOut.pipe(HttpApiSchema.status(401)),
}) {}
