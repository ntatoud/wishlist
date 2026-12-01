import { Schema } from "effect";
import { HttpApiMiddleware, HttpApiSchema } from "effect/http-api";

import type { CurrentUser } from "#/auth/current-user.ts";
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from "#/http-status.ts";

/**
 * The request has no Session, or one that is no longer valid. A plain tagged
 * struct on the wire, not an error class.
 */
export const SignedOut = Schema.TaggedStruct("SignedOut", {});

/**
 * The signed-in User lacks the Permission the endpoint requires (ADR 0003).
 * A plain tagged struct on the wire, not an error class.
 */
export const Forbidden = Schema.TaggedStruct("Forbidden", {});

/**
 * Only a signed-in User holding the endpoint's `RequiredPermission` passes:
 * the endpoints behind it answer 401 `SignedOut` without a Session, 403
 * `Forbidden` without the Permission, and their handlers get `CurrentUser`.
 */
export class Authenticated extends HttpApiMiddleware.Service<
  Authenticated,
  { provides: CurrentUser }
>()("@wishlist/contracts/auth/Authenticated", {
  error: [
    SignedOut.pipe(HttpApiSchema.status(HTTP_UNAUTHORIZED)),
    Forbidden.pipe(HttpApiSchema.status(HTTP_FORBIDDEN)),
  ],
}) {}
