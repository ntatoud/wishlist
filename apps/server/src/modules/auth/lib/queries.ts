import { executor } from "@wishlist/effect-kysely/kysely";
import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { db } from "#/modules/database/index.ts";

const UserRow = Schema.Struct({
  displayName: Schema.String,
  email: Schema.String,
  id: Schema.String,
});

const NewUser = Schema.Struct({
  authRevision: Schema.String,
  displayName: Schema.String,
  email: Schema.String,
  id: Schema.String,
});

/**
 * The queries of the `users` table. A SqlError, or a row that does not decode,
 * is a defect.
 */
export const makeUserQueries = Effect.gen(function* makeUserQueries() {
  const execute = yield* executor;

  const userWith = (column: "email" | "id") =>
    SqlSchema.findOneOption({
      Request: Schema.String,
      Result: UserRow,
      execute: (value) =>
        execute(
          db
            .selectFrom("users")
            .select(["id", "email", "displayName"])
            .where(column, "=", value)
        ),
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

  // Only an enabled User may hold a Session.
  const enabledUser = SqlSchema.findOne({
    Request: Schema.String,
    Result: UserRow,
    execute: (id) =>
      execute(
        db
          .selectFrom("users")
          .select(["id", "email", "displayName"])
          .where("id", "=", id)
          .where("enabled", "=", true)
      ),
  });

  return {
    enabledUser,
    insertUser: insert,
    newUserId: newId(undefined).pipe(
      Effect.map(({ id }) => id),
      Effect.orDie
    ),
    userWithEmail: (email: string) => userWithEmail(email).pipe(Effect.orDie),
    userWithId: (id: string) => userWithId(id).pipe(Effect.orDie),
  };
});
