import { Schema as AuthSchema } from "@yielded/auth";
import { AuthPersistence } from "@yielded/auth-persistence";
import { Effect } from "effect";

import { AppAuth, signInRequirement } from "#/modules/auth/lib/auth.ts";

export const Persistence = AuthPersistence.make(AppAuth);

/** The columns of `users` that yielded reads; the others are ours. */
const users = AuthPersistence.table({
  columns: {
    enabled: { name: "enabled", type: "boolean" },
    id: { name: "id", type: "text" },
    securityRevision: { name: "auth_revision", type: "text" },
  },
  name: "users",
  unique: [["id"]],
});

/**
 * Users are ours; yielded's tables are named `auth_<role>` and created by our
 * migration `0002_create_users_and_auth`.
 */
export const storage = Persistence.managed({
  prefix: "auth",
  subjects: {
    activeValue: true,
    id: "id",
    idCodec: AuthSchema.SubjectId,
    requirements: () => Effect.succeed(signInRequirement),
    securityRevision: "securityRevision",
    status: "enabled",
    table: users,
  },
});
