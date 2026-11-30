import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { Role } from "@wishlist/contracts/auth/permissions";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const UserRow = Schema.Struct({
  displayName: Schema.String,
  email: Schema.String,
  id: Schema.String,
});

/** The User of a Session, with their Role, as `Authenticated` reads them. */
const SignedInUserRow = Schema.Struct({
  displayName: Schema.String,
  email: Schema.String,
  id: Schema.String,
  role: Schema.NullOr(Role),
});

const NewUser = Schema.Struct({
  authRevision: Schema.String,
  displayName: Schema.String,
  email: Schema.String,
  id: Schema.String,
});

/**
 * The User with `id`, if enabled: only an enabled User may hold a Session. The
 * one rule both Session lookups share.
 */
const enabledWithId = (id: string) =>
  db.selectFrom("users").where("id", "=", id).where("enabled", "=", true);

/**
 * The queries of the `users` table. A SqlError, or a row that does not decode,
 * is a defect.
 */
export const makeUserQueries = Effect.gen(function* makeUserQueries() {
  const execute = yield* executor;

  const users = db.selectFrom("users").select(["id", "email", "displayName"]);

  const userWith = (column: "email" | "id") =>
    SqlSchema.findOneOption({
      Request: Schema.String,
      Result: UserRow,
      execute: (value) => execute(users.where(column, "=", value)),
    });

  const userWithEmail = userWith("email");
  const userWithId = userWith("id");

  // Postgres makes User ids; Sign-up asks for one before it registers.
  const newId = SqlSchema.findOne({
    Request: Schema.Void,
    Result: Schema.Struct({ id: Schema.String }),
    execute: () => execute(db.selectNoFrom(sql<string>`uuidv7()`.as("id"))),
  });

  const insert = SqlSchema.findOne({
    Request: NewUser,
    Result: Schema.Struct({ id: Schema.String }),
    execute: (user) =>
      execute(db.insertInto("users").values(user).returning("id")),
  });

  const enabledUser = SqlSchema.findOne({
    Request: Schema.String,
    Result: UserRow,
    execute: (id) =>
      execute(enabledWithId(id).select(["id", "email", "displayName"])),
  });

  // Read on every request behind `Authenticated`, so a change of Role takes
  // effect on the User's next request (ADR 0003).
  const signedInUser = SqlSchema.findOneOption({
    Request: Schema.String,
    Result: SignedInUserRow,
    execute: (id) =>
      execute(enabledWithId(id).select(["id", "displayName", "email", "role"])),
  });

  const setRole = SqlSchema.void({
    Request: Schema.Struct({ id: Schema.String, role: Schema.NullOr(Role) }),
    execute: ({ id, role }) =>
      execute(db.updateTable("users").set({ role }).where("id", "=", id)),
  });

  return {
    enabledUser,
    insertUser: insert,
    newUserId: newId(undefined).pipe(
      Effect.map(({ id }) => id),
      Effect.orDie
    ),
    setRole: (id: string, role: typeof Role.Type | null) =>
      setRole({ id, role }).pipe(Effect.orDie),
    signedInUser: (id: string) => signedInUser(id).pipe(Effect.orDie),
    userWithEmail: (email: string) => userWithEmail(email).pipe(Effect.orDie),
    userWithId: (id: string) => userWithId(id).pipe(Effect.orDie),
  };
});
