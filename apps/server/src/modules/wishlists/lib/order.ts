import { DateTime, Effect } from "effect";
import { sql } from "kysely";
import type { Kysely, SelectQueryBuilder } from "kysely";

import type { db } from "#/modules/database/index.ts";

type Tables = typeof db extends Kysely<infer Schema> ? Schema : never;

/** A query of `wishlists`, whatever it selects. */
type WishlistsQuery<Row> = SelectQueryBuilder<Tables, "wishlists", Row>;

/** The server's current date in UTC, `YYYY-MM-DD`: the `today` of the order. */
export const todayUtc = DateTime.now.pipe(
  Effect.map(DateTime.formatIsoDateUtc)
);

const eventDate = sql.ref("wishlists.eventDate");

/** `today`, a `YYYY-MM-DD` date, as a Postgres `date`. */
const asDate = (today: string) => sql`${today}::date`;

/**
 * Whether the Wishlist's event date is before `today` (`YYYY-MM-DD`): one
 * dated today is upcoming, an undated one never past.
 */
export const isPast = (today: string) =>
  sql<boolean>`coalesce(${eventDate} < ${asDate(today)}, false)`.as("isPast");

/**
 * Orders Wishlists as V1 lists them, `today` being a `YYYY-MM-DD` date:
 * upcoming ones, soonest first; then undated ones, newest first; then past
 * ones, most recent date first. A tie goes to the newest Wishlist. The one
 * place this order lives: every listing of Wishlists goes through it.
 */
export const inV1Order =
  (today: string) =>
  <Row>(query: WishlistsQuery<Row>): WishlistsQuery<Row> => {
    const date = asDate(today);

    return (
      query
        .orderBy(
          sql`case when ${eventDate} >= ${date} then 0 when ${eventDate} is null then 1 else 2 end`
        )
        .orderBy(sql`case when ${eventDate} >= ${date} then ${eventDate} end`)
        .orderBy(
          sql`case when ${eventDate} < ${date} then ${eventDate} end`,
          "desc"
        )
        .orderBy("wishlists.createdAt", "desc")
        // uuidv7 ids grow with time: they break a tie of `created_at`.
        .orderBy("wishlists.id", "desc")
    );
  };
