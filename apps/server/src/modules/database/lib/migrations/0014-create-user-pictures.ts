import { Effect } from "effect";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * Profile pictures (ADR 0012): `users.picture_hash`, the hash of the User's
 * picture or null for none, which every read of a User can turn into the
 * picture's URL, and `user_pictures`, its bytes, one row per User, deleted
 * with them. The bytes stay out of `users`, which every Session reads.
 */
export const createUserPictures = Effect.gen(function* createUserPictures() {
  const execute = yield* executor;

  yield* execute(schema.alterTable("users").addColumn("picture_hash", "text"));

  yield* execute(
    schema
      .createTable("user_pictures")
      .addColumn("user_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("bytes", "bytea", (column) => column.notNull())
      .addPrimaryKeyConstraint("user_pictures_pkey", ["user_id"])
  );
});
