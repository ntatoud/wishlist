import { Effect } from "effect";
import { SqlClient } from "effect/sql";

/**
 * A Secret Wish outlives its creator's delete as a deleted row, so another
 * Friend's Reservation on it keeps its "Wish deleted" trace (issue #178).
 * `added_by_id` now goes null when the creator is deleted, and the trigger
 * deletes (softly) every row that loses its creator, in the same statement:
 * no row is ever left as a live Wish of the Owner, and every query the Owner
 * runs leaves deleted rows out.
 */
export const keepSecretWishesOfDeletedUsers = Effect.gen(
  function* keepSecretWishesOfDeletedUsers() {
    const client = yield* SqlClient.SqlClient;

    yield* client.unsafe(`
      ALTER TABLE wishes
        DROP CONSTRAINT wishes_added_by_id_fkey,
        ADD CONSTRAINT wishes_added_by_id_fkey
          FOREIGN KEY (added_by_id) REFERENCES users (id) ON DELETE SET NULL
    `);

    yield* client.unsafe(`
      CREATE FUNCTION delete_orphaned_secret_wish() RETURNS trigger
      LANGUAGE plpgsql AS $$
      BEGIN
        NEW.deleted_at := coalesce(OLD.deleted_at, now());
        NEW.updated_at := now();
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
