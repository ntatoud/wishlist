import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * `circles`, the named sets of Friends of an Owner, and `circle_members`, who
 * is in each. A unique key on the Owner and the lowercased name refuses a
 * name another of the Owner's Circles holds in any letter case, even when two
 * requests race. Deleting a Circle deletes its members' rows.
 */
export const createCircles = Effect.gen(function* createCircles() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("circles")
      .addColumn("id", "uuid", (column) =>
        column.notNull().defaultTo(sql`uuidv7()`)
      )
      .addColumn("owner_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("name", "text", (column) => column.notNull())
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addColumn("updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("circles_pkey", ["id"])
  );

  // Also serves the lookups of an Owner's Circles.
  yield* execute(
    schema
      .createIndex("circles_owner_name_key")
      .unique()
      .on("circles")
      .columns(["owner_id", sql`lower(name)`])
  );

  yield* execute(
    schema
      .createTable("circle_members")
      .addColumn("circle_id", "uuid", (column) =>
        column.notNull().references("circles.id").onDelete("cascade")
      )
      .addColumn("friend_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("circle_members_pkey", [
        "circle_id",
        "friend_id",
      ])
  );

  // The primary key serves lookups by Circle; this one, by Friend.
  yield* execute(
    schema
      .createIndex("circle_members_friend_idx")
      .on("circle_members")
      .columns(["friend_id"])
  );
});
