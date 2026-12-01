import { Effect } from "effect";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

/**
 * The event date of a Wishlist: a `date`, with no time or time zone, `null`
 * when unset. For information only: nothing reads it to archive or hide.
 */
export const addWishlistEventDate = Effect.gen(
  function* addWishlistEventDate() {
    const execute = yield* executor;

    yield* execute(
      schema.alterTable("wishlists").addColumn("event_date", "date")
    );
  }
);
