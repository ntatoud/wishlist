import { AuthContract } from "@yielded/auth";
import { Schema } from "effect";

/** What every Session carries about its User. */
export const SessionClaims = Schema.Struct({
  displayName: Schema.String,
});

/**
 * yielded's auth contract: `getSession`, `requireSession`, `signOut` and
 * `renewSession` under `/api/auth`. Sign-up is ours (`#/auth/api.ts`): yielded
 * has no browser action for it.
 */
export const AuthApi = AuthContract.make("wishlist/auth", {
  basePath: "/api/auth",
  claims: SessionClaims,
});
