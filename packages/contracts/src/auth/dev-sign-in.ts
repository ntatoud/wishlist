import { Schema } from "effect";

import { Email } from "#/auth/sign-up.ts";

/**
 * The Users `pnpm db:seed` creates, for development only. They share one
 * password, known to the server alone; the web app signs in as one of them
 * with Dev sign-in, by email.
 */
export const DEV_USERS = [
  { displayName: "User", email: "user@wishlist.dev" },
  { displayName: "Friend", email: "friend@wishlist.dev" },
] as const;

export const DevSignInInput = Schema.Struct({ email: Email });

/**
 * Dev sign-in refused: the server is not in development, or no seeded User
 * has this email (run `pnpm db:seed`).
 */
export const DevSignInUnavailable = Schema.TaggedStruct(
  "DevSignInUnavailable",
  {}
);
