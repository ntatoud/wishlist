import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * `wishes`, the Wishes of a Wishlist. `price` is in minor units of the
 * Wishlist's currency. `image_url` links to an image on another site, until
 * images are uploaded. `content_updated_at` moves only when the title, link,
 * image, price or note changes, unlike `updated_at`: it tells a reserver the
 * Wish changed since they reserved it. Deleting is soft (`deleted_at`).
 */
export const createWishes = Effect.gen(function* createWishes() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("wishes")
      .addColumn("id", "uuid", (column) =>
        column.notNull().defaultTo(sql`uuidv7()`)
      )
      .addColumn("wishlist_id", "uuid", (column) =>
        column.notNull().references("wishlists.id").onDelete("cascade")
      )
      .addColumn("title", "text", (column) => column.notNull())
      .addColumn("url", "text")
      .addColumn("image_url", "text")
      .addColumn("price", "integer")
      .addColumn("note", "text")
      .addColumn("archived_at", "timestamptz")
      .addColumn("archive_reason", "text")
      .addColumn("deleted_at", "timestamptz")
      .addColumn("content_updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addColumn("updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("wishes_pkey", ["id"])
  );

  yield* execute(
    schema
      .createIndex("wishes_wishlist_idx")
      .on("wishes")
      .columns(["wishlist_id"])
  );
});
