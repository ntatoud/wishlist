import type { Auth } from "@yielded/auth";
import { Context, Schema } from "effect";
import type { HttpRouter } from "effect/http";
import { HttpApiMiddleware, HttpApiSchema } from "effect/http-api";

/** The signed-in User, as the app shows them. */
export const User = Schema.Struct({
  displayName: Schema.String,
  id: Schema.String,
});

export type User = typeof User.Type;

/** The User of the request's Session, given to every handler behind `Authenticated`. */
export class CurrentUser extends Context.Service<CurrentUser, User>()(
  "@wishlist/contracts/auth/CurrentUser"
) {}

/**
 * The request has no Session, or one that is no longer valid. A plain tagged
 * struct on the wire, not an error class.
 */
export const SignedOut = Schema.TaggedStruct("SignedOut", {});

/**
 * Only a signed-in User passes: the endpoints behind it answer 401
 * `SignedOut` without a Session. The server reads the Session through
 * yielded's request boundary (`withAuth`), so it requires its `AuthRequest`.
 */
export class Authenticated extends HttpApiMiddleware.Service<
  Authenticated,
  {
    provides: CurrentUser;
    requires: HttpRouter.Request.From<"Requires", Auth.AuthRequest>;
  }
>()("@wishlist/contracts/auth/Authenticated", {
  error: SignedOut.pipe(HttpApiSchema.status(401)),
}) {}
