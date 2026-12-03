import { Effect } from "effect";
import { SqlClient } from "effect/sql";

/**
 * A deleted User's Secret Wishes lose their note: it is the User's own words,
 * and nothing needs it once they are gone. Title, link and price stay, so
 * another Friend's Reservation still shows which gift it was (ADR 0011). The
 * note goes on a deleted Wishlist too, where the row is otherwise left as it
 * is. A Friendship's end keeps the note: its creator is still a User.
 */
export const eraseSecretWishNotesOfDeletedUsers = Effect.gen(
  function* eraseSecretWishNotesOfDeletedUsers() {
    const client = yield* SqlClient.SqlClient;

    // The same soft delete as a Wish's own (`wishlists/lib/wish-queries.ts`)
    // and a Friendship's end (`friends/lib/queries.ts`): a change to what
    // "deleted" sets changes all three.
    yield* client.unsafe(`
      CREATE OR REPLACE FUNCTION delete_orphaned_secret_wish() RETURNS trigger
      LANGUAGE plpgsql AS $$
      BEGIN
        NEW.note := NULL;
        NEW.updated_at := now();
        IF EXISTS (
          SELECT 1 FROM wishlists
          WHERE id = NEW.wishlist_id AND deleted_at IS NULL
        ) THEN
          NEW.deleted_at := coalesce(OLD.deleted_at, now());
        END IF;
        RETURN NEW;
      END;
      $$
    `);
  }
);
