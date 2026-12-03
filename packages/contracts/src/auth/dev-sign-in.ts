import { Schema } from "effect";

import { Email } from "#/auth/sign-up.ts";

/**
 * The Users `pnpm db:seed` creates, for development only, one of them an
 * Admin. They share one password, known to the server alone; the web app signs in as one of them
 * with Dev sign-in, by email.
 */
export const DEV_USERS = [
  {
    displayName: "User",
    email: "user@wishlist.dev",
    handle: "user",
    role: null,
  },
  {
    displayName: "Friend",
    email: "friend@wishlist.dev",
    handle: "friend",
    role: null,
  },
  {
    displayName: "Admin",
    email: "admin@wishlist.dev",
    handle: "admin",
    role: "admin",
  },
  {
    displayName: "Alice Martin",
    email: "alice@wishlist.dev",
    handle: "alice",
    role: null,
  },
  {
    displayName: "Bastien Roux",
    email: "bastien@wishlist.dev",
    handle: "bastien",
    role: null,
  },
  {
    displayName: "Chloé Petit",
    email: "chloe@wishlist.dev",
    handle: "chloe",
    role: null,
  },
  {
    displayName: "David Moreau",
    email: "david@wishlist.dev",
    handle: "david",
    role: null,
  },
  {
    displayName: "Emma Laurent",
    email: "emma@wishlist.dev",
    handle: "emma",
    role: null,
  },
  {
    displayName: "Félix Girard",
    email: "felix@wishlist.dev",
    handle: "felix",
    role: null,
  },
  {
    displayName: "Gabrielle Fontaine",
    email: "gabrielle@wishlist.dev",
    handle: "gabrielle",
    role: null,
  },
  {
    displayName: "Hugo Lambert",
    email: "hugo@wishlist.dev",
    handle: "hugo",
    role: null,
  },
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
