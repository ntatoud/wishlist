import { AuthContract } from "@yielded/auth";
import { Schema } from "effect";

/** What every Session carries about its User. */
export const SessionClaims = Schema.Struct({
  displayName: Schema.String,
});

/** The name of yielded's group in the `Api`; the server's handlers use it too. */
export const SESSION_GROUP = "session" as const;

/**
 * yielded's auth contract under `/api/auth`: `getSession`, `requireSession`,
 * `signOut` and `renewSession`, and `signIn`, its password Sign-in. Sign-up is
 * ours (`#/auth/api.ts`): yielded has no browser action for it.
 */
export const AuthApi = AuthContract.make("wishlist/auth", {
  actions: (sessions) => ({
    signIn: AuthContract.passwordSignIn(sessions),
  }),
  basePath: "/api/auth",
  claims: SessionClaims,
});
