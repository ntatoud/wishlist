import { assert, describe, it } from "@effect/vitest";
import { Duration, Effect } from "effect";
import { SqlClient } from "effect/sql";

import { replaceDataOnce } from "#/modules/database/index.ts";
import { TestDatabase } from "#/modules/testing/index.ts";
import { seed } from "#/seed.ts";

const timeout = Duration.toMillis(Duration.seconds(60));

const summary = Effect.gen(function* summary() {
  const sql = yield* SqlClient.SqlClient;

  const friends = yield* sql<{ readonly pair: string }>`
    SELECT a.handle || '+' || b.handle AS pair FROM friendships
    JOIN users a ON a.id = first_user_id
    JOIN users b ON b.id = second_user_id`;

  const wishlists = yield* sql<{
    readonly handle: string;
    readonly wishes: number;
  }>`
    SELECT u.handle, count(w.id)::int AS wishes FROM wishlists l
    JOIN users u ON u.id = l.owner_id
    LEFT JOIN wishes w ON w.wishlist_id = l.id
    GROUP BY u.handle ORDER BY u.handle`;

  const reservations = yield* sql<{ readonly reservation: string }>`
    SELECT u.handle || ':' || w.title AS reservation FROM reservations r
    JOIN users u ON u.id = r.user_id
    JOIN wishes w ON w.id = r.wish_id`;

  const flags = yield* sql<{
    readonly name: string;
    readonly enabled: boolean;
  }>`
    SELECT name, enabled FROM feature_flags ORDER BY name`;

  return {
    flags: flags.map(({ name, enabled }) => `${name}:${enabled}`),
    friends: friends.map(({ pair }) => pair.split("+").toSorted().join("+")),
    reservations: reservations.map(({ reservation }) => reservation),
    wishlists: wishlists.map(({ handle, wishes }) => `${handle}:${wishes}`),
  };
}).pipe(Effect.orDie);

describe("pnpm db:seed's data", () => {
  it.effect(
    "makes User and Friend Friends, each with a Wishlist of Wishes, User reserving one of Friend's, and runs again without doubling them",
    () =>
      Effect.gen(function* seeds() {
        yield* seed;
        yield* seed;

        assert.deepStrictEqual(yield* summary, {
          flags: [],
          friends: ["friend+user"],
          reservations: ["user:Headphones"],
          wishlists: ["friend:2", "user:3"],
        });
      }).pipe(Effect.provide(TestDatabase)),
    timeout
  );

  it.effect(
    "fills a Deploy Preview's emptied database",
    () =>
      Effect.gen(function* fillsPreview() {
        assert.isTrue(yield* replaceDataOnce(seed));

        assert.deepStrictEqual(yield* summary, {
          flags: [],
          friends: ["friend+user"],
          reservations: ["user:Headphones"],
          wishlists: ["friend:2", "user:3"],
        });
      }).pipe(Effect.provide(TestDatabase)),
    timeout
  );
});
