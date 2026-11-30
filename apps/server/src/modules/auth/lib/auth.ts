import { Auth, Password, Sessions } from "@yielded/auth";
import { Schema } from "effect";

import { AuthApi } from "@wishlist/contracts/auth/auth";

/**
 * What Sign-up hands to the User row, beside the email: its display name, its
 * Handle, and the id Sign-up picked for it, to find it once registered.
 */
export const Registration = Schema.Struct({
  displayName: Schema.String,
  handle: Schema.String,
  id: Schema.String,
});

/**
 * yielded bound to our contract: email and password, Sessions stored in
 * Postgres with yielded's default lifetimes (30 days at most, 7 idle).
 */
export const AppAuth = Auth.make(AuthApi, {
  defaultStrategy: "password",
  sessions: Sessions.stateful(),
  strategies: {
    // yielded only registers with a password reset configured. Reset is out
    // of scope: the contract exposes no reset action, so no code is ever sent.
    password: Password.make({
      registration: Registration,
      reset: Password.resetCode(),
    }),
  },
});

/** A password alone proves who the User is. */
export const signInRequirement = Sessions.AuthenticationRequirement.make({
  alternatives: [
    {
      factors: ["knowledge"],
      minimumCredentials: 1,
      phishingResistant: false,
      userVerified: false,
    },
  ],
  maximumAgeMillis: 300_000,
});
