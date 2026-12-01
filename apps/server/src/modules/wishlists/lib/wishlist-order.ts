import { sql } from "kysely";

import { db } from "#/modules/database/index.ts";

// Today is the server's date in UTC: a Wishlist dated today is still upcoming.
const today = sql<string>`(now() at time zone 'utc')::date`;

/** Whether the Wishlist's event date is before today; never for an undated one. */
export const isPast = sql<boolean>`coalesce(event_date < ${today}, false)`.as(
  "isPast"
);

/**
 * The live (not deleted) Wishlists of `ownerId` in V1's order: upcoming dated
 * ones, soonest first; then undated ones, newest first; then past ones, most
 * recent date first. Within a group, uuidv7 ids grow with time: the newest
 * breaks a tie. Select the columns on it.
 */
export const liveWishlistsInOrder = (ownerId: string) =>
  db
    .selectFrom("wishlists")
    .where("ownerId", "=", ownerId)
    .where("deletedAt", "is", null)
    .orderBy(
      sql`case when event_date is null then 1 when event_date >= ${today} then 0 else 2 end`
    )
    .orderBy(sql`case when event_date >= ${today} then event_date end`)
    .orderBy(sql`case when event_date is null then created_at end`, (order) =>
      order.desc()
    )
    .orderBy(
      sql`case when event_date < ${today} then event_date end`,
      (order) => order.desc()
    )
    .orderBy("id", "desc");
