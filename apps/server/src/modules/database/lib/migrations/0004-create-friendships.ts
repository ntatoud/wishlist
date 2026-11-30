import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * Friends (#42). A User's Invite link token: 22 base64url characters, kept in
 * plain text since its User must see and copy it, `null` until first used.
 * `friendships` holds each pair of Friends once: the smaller User id first.
 */
export const createFriendships = Effect.gen(function* createFriendships() {
  const execute = yield* executor;

  yield* execute(
    schema
      .alterTable("users")
      .addColumn("invite_token", "text", (column) =>
        column.unique().check(sql`invite_token ~ '^[A-Za-z0-9_-]{22}$'`)
      )
  );

  yield* execute(
    schema
      .createTable("friendships")
      .addColumn("first_user_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("second_user_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("friendships_pkey", [
        "first_user_id",
        "second_user_id",
      ])
      .addCheckConstraint(
        "friendships_ordered_pair",
        sql`first_user_id < second_user_id`
      )
  );

  // The primary key serves lookups by the first id; this one, by the second.
  yield* execute(
    schema
      .createIndex("friendships_second_user_idx")
      .on("friendships")
      .columns(["second_user_id"])
  );
});
