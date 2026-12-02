# A database trigger turns a Some left empty into Only me

A Wishlist's Audience is `all-friends`, `only-me` or `some` (`wishlists.audience`); a Some names Circles in `wishlist_audience_circles` and Friends in `wishlist_audience_friends`. A Some must never name nobody, and when the last Circle or Friend it named goes, the Wishlist becomes Only me, never wider (issue #68).

Rows leave those tables along several paths: a Circle's delete cascades, a Friendship's end deletes its Friends' rows (`apps/server/src/modules/friends`), a User's delete cascades, and later features will add more. A deferred constraint trigger on both tables (migration `0010-add-wishlist-audience.ts`) does the fallback on every path at once.

## Considered Options

- The fallback in each module that deletes a row (circles, friends): every new path must remember it, and a cascade from a User's delete runs no module code at all.
- A shared helper the modules call: still skipped by a cascade, and the friends module would import the wishlists module, which imports it.
- A row-level trigger that is not deferred: a change of Audience clears the rows before it writes the new ones, so it would narrow a Some for a moment, mid-transaction.

## Consequences

- The fallback lives in SQL, not TypeScript: a reader of the circles or friends module does not see it. The comments next to their deletes point to it.
- The trigger runs at commit. A change of Audience that clears and rewrites the rows in one transaction sees no fallback; one that leaves a Some empty is not possible, as the contract refuses a Some naming nobody.
- Two transactions that each delete one of a Some's last two rows, at the same moment, can each see the other's row and both commit a Some naming nobody. Every read treats such a Some as Only me (`audienceColumn` in `apps/server/src/modules/wishlists/lib/audience-queries.ts`), so it is never wider and never fails to decode.
- Lock order: a Circle's delete or a Friendship's end locks the Circle or the Friendship, then the Audience rows it deletes, then, from the trigger, the Wishlist. A change of Audience takes the same order: `for share` on the Circles and Friendships it names, `for update` on the Wishlist's current Audience rows, then the Wishlist. No test covers it: PGlite runs one connection, so two transactions never race there.
