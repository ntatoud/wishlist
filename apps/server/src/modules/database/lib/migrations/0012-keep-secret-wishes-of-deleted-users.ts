import { Effect } from "effect";
import { SqlClient } from "effect/sql";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * A Secret Wish outlives its creator's delete as a deleted row, so another
 * Friend's Reservation on it keeps its "Wish deleted" trace. `added_by_id`
 * now goes null when the creator is deleted, and the trigger deletes (softly)
 * the row in the same statement: no row is ever left as a live Wish of the
 * Owner, and every query the Owner runs leaves deleted rows out. A row on a
 * deleted Wishlist stays as it is, so its trace stays "Wishlist deleted"
 * (ADR 0011).
 */
export const keepSecretWishesOfDeletedUsers = Effect.gen(
  function* keepSecretWishesOfDeletedUsers() {
    const execute = yield* executor;
    const client = yield* SqlClient.SqlClient;

    yield* execute(
      schema.alterTable("wishes").dropConstraint("wishes_added_by_id_fkey")
    );

    yield* execute(
      schema
        .alterTable("wishes")
        .addForeignKeyConstraint(
          "wishes_added_by_id_fkey",
          ["added_by_id"],
          "users",
          ["id"],
          (constraint) => constraint.onDelete("set null")
        )
    );

    // The same soft delete as a Wish's own (`wishlists/lib/wish-queries.ts`)
    // and a Friendship's end (`friends/lib/queries.ts`): a change to what
    // "deleted" sets changes all three.
    yield* client.unsafe(`
      CREATE FUNCTION delete_orphaned_secret_wish() RETURNS trigger
      LANGUAGE plpgsql AS $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM wishlists
          WHERE id = NEW.wishlist_id AND deleted_at IS NULL
        ) THEN
          NEW.deleted_at := coalesce(OLD.deleted_at, now());
          NEW.updated_at := now();
        END IF;
        RETURN NEW;
      END;
      $$
    `);

    yield* client.unsafe(`
      CREATE TRIGGER wishes_delete_orphaned_secret
        BEFORE UPDATE OF added_by_id ON wishes
        FOR EACH ROW
        WHEN (OLD.added_by_id IS NOT NULL AND NEW.added_by_id IS NULL)
        EXECUTE FUNCTION delete_orphaned_secret_wish()
    `);
  }
);
