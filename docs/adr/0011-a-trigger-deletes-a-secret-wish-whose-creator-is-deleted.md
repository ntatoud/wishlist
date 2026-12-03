# A database trigger deletes a Secret Wish whose creator is deleted

A Secret Wish is a row of `wishes` whose `added_by_id` names the Friend who added it (migration `0011-add-secret-wishes.ts`). When its creator stops being the Owner's Friend, or deletes themselves, it is deleted, and another Friend's Reservation on it keeps V0's "Wish deleted" trace (issue #178). A trace needs the row: a hard delete takes the Reservation with it.

A Friendship's end runs module code (`apps/server/src/modules/friends`), which soft-deletes the rows. A User's delete runs none: rows that reference the User go by `on delete cascade`. So `added_by_id` goes null instead (`on delete set null`), and a row trigger (migration `0012-keep-secret-wishes-of-deleted-users.ts`) soft-deletes each row in the same statement.

Neither path touches a row on a deleted Wishlist: its trace stays "Wishlist deleted", where a deleted Wish would win (`stateOf` in `apps/server/src/modules/wishlists/lib/reservations.ts`).

## Considered Options

- Soft-delete the creator's Secret Wishes in the auth module before deleting the User: the auth module would reach into the wishlists' table, and any other path that deletes a User would have to remember it.
- Keep `on delete cascade`: no trace for another Friend's Reservation, against the decision of issue #157.

## Consequences

- A Secret Wish whose creator is deleted reads as a deleted Wish of the Owner (`added_by_id` null). Every query the Owner runs leaves deleted Wishes and deleted Wishlists out, so it never reaches them. One on a deleted Wishlist stays live there, out of reach the same way: no Wishlist is ever restored.
- The trigger also erases the row's note, on a live or deleted Wishlist alike (migration `0013-erase-secret-wish-notes-of-deleted-users.ts`, issue #266): the note is the deleted User's own words, and nothing needs it once they are gone. Title, link and price stay: they describe the gift, not the User, and another Friend's Reservation shows them so the trace still says which gift it was. A Friendship's end keeps the note, since its creator is still a User.
- What "deleted" sets is written three times: the Wish's own delete, the Friendship's end and the trigger. The trigger's comment points to the other two.
