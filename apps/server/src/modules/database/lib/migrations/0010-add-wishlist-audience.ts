import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * The Audience of a Wishlist: `all-friends`, the default, `only-me`, or
 * `some`, whose Circles and Friends `wishlist_audience_circles` and
 * `wishlist_audience_friends` hold.
 *
 * A `some` is never left naming nobody: once a Circle is deleted, a Friend's
 * row goes (a Friendship ending, a User deleted), or anything else deletes a
 * row, the trigger turns a `some` left empty into `only-me`, never wider. A
 * trigger, so every path that deletes a row is covered, cascades included.
 * Deferred to the commit, so a write that replaces the rows in one
 * transaction sees no fallback (ADR 0010).
 */
export const addWishlistAudience = Effect.gen(function* addWishlistAudience() {
  const execute = yield* executor;
  const client = yield* SqlClient.SqlClient;

  yield* execute(
    schema.alterTable("wishlists").addColumn("audience", "text", (column) =>
      column
        .notNull()
        .defaultTo("all-friends")
        .check(sql`audience IN ('all-friends', 'only-me', 'some')`)
    )
  );

  yield* execute(
    schema
      .createTable("wishlist_audience_circles")
      .addColumn("wishlist_id", "uuid", (column) =>
        column.notNull().references("wishlists.id").onDelete("cascade")
      )
      .addColumn("circle_id", "uuid", (column) =>
        column.notNull().references("circles.id").onDelete("cascade")
      )
      .addPrimaryKeyConstraint("wishlist_audience_circles_pkey", [
        "wishlist_id",
        "circle_id",
      ])
  );

  // The primary key serves lookups by Wishlist; this one, a Circle's delete.
  yield* execute(
    schema
      .createIndex("wishlist_audience_circles_circle_idx")
      .on("wishlist_audience_circles")
      .columns(["circle_id"])
  );

  yield* execute(
    schema
      .createTable("wishlist_audience_friends")
      .addColumn("wishlist_id", "uuid", (column) =>
        column.notNull().references("wishlists.id").onDelete("cascade")
      )
      .addColumn("friend_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addPrimaryKeyConstraint("wishlist_audience_friends_pkey", [
        "wishlist_id",
        "friend_id",
      ])
  );

  // The primary key serves lookups by Wishlist; this one, a Friendship ending.
  yield* execute(
    schema
      .createIndex("wishlist_audience_friends_friend_idx")
      .on("wishlist_audience_friends")
      .columns(["friend_id"])
  );

  yield* client.unsafe(`
    CREATE FUNCTION narrow_empty_audience() RETURNS trigger
    LANGUAGE plpgsql AS $$
    BEGIN
      UPDATE wishlists
        SET audience = 'only-me', updated_at = now()
        WHERE id = OLD.wishlist_id
          AND audience = 'some'
          AND NOT EXISTS (
            SELECT 1 FROM wishlist_audience_circles
            WHERE wishlist_id = OLD.wishlist_id
          )
          AND NOT EXISTS (
            SELECT 1 FROM wishlist_audience_friends
            WHERE wishlist_id = OLD.wishlist_id
          );
      RETURN NULL;
    END;
    $$
  `);

  for (const table of [
    "wishlist_audience_circles",
    "wishlist_audience_friends",
  ]) {
    yield* client.unsafe(`
      CREATE CONSTRAINT TRIGGER ${table}_narrow
        AFTER DELETE ON ${table}
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION narrow_empty_audience()
    `);
  }
});
