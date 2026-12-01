import { Effect } from "effect";

import { DEV_USERS } from "@wishlist/contracts/auth/dev-sign-in";
import { executor } from "@wishlist/effect-kysely/kysely";

import { seedDevUsers } from "#/modules/auth/index.ts";
import { db } from "#/modules/database/index.ts";
import { seedReleaseFlags } from "#/modules/feature-flags/index.ts";

const [devUser, devFriend] = DEV_USERS;

/** The first row, which the seed just wrote or found: none is a defect. */
const first = <A>(rows: readonly A[], what: string) => {
  const [row] = rows;

  return row === undefined
    ? Effect.die(new Error(`Seed: no ${what}`))
    : Effect.succeed(row);
};

interface SeedWish {
  readonly title: string;
  readonly url: string | null;
  readonly price: number | null;
  readonly note: string | null;
}

/** The Wish of Friend's Wishlist that User reserves, so Reserved is not empty. */
const RESERVED_TITLE = "Headphones";

/** The Wishlist each of these dev Users gets, by email. Prices in cents. */
const WISHLISTS: readonly {
  readonly email: string;
  readonly name: string;
  readonly wishes: readonly SeedWish[];
}[] = [
  {
    email: devUser.email,
    name: "Birthday",
    wishes: [
      {
        note: "Any colour but beige",
        price: 4500,
        title: "Wool scarf",
        url: "https://example.com/scarf",
      },
      {
        note: null,
        price: 2490,
        title: "The Left Hand of Darkness",
        url: "https://example.com/book",
      },
      { note: "Surprise me", price: null, title: "A board game", url: null },
    ],
  },
  {
    email: devFriend.email,
    name: "Christmas",
    wishes: [
      {
        note: null,
        price: 12_900,
        title: "Headphones",
        url: "https://example.com/headphones",
      },
      {
        note: "Size 42",
        price: 8000,
        title: "Running shoes",
        url: "https://example.com/shoes",
      },
    ],
  },
];

/**
 * `pnpm db:seed`, and the data of a Deploy Preview (ADR 0006): the dev Users,
 * User and Friend as Friends, a Wishlist with Wishes for each of them, one of
 * Friend's Wishes reserved by User, and every Release flag on (ADR 0008). A dev
 * User that already has a Wishlist keeps it, a reserved Wish its Reservation,
 * and a flag already set its state, so it can run again.
 */
export const seed = Effect.gen(function* seed() {
  const execute = yield* executor;

  yield* seedDevUsers;
  yield* seedReleaseFlags;

  const idOf = Effect.fn(function* idOf(email: string) {
    const rows = yield* execute(
      db.selectFrom("users").select("id").where("email", "=", email)
    );

    const { id } = yield* first(rows, `dev User ${email}`);

    return id;
  });

  const userId = yield* idOf(devUser.email);
  const friendId = yield* idOf(devFriend.email);

  // `friendships_ordered_pair`: the smaller id first.
  const [firstUserId, secondUserId] =
    userId < friendId ? [userId, friendId] : [friendId, userId];

  yield* execute(
    db
      .insertInto("friendships")
      .values({ firstUserId, secondUserId })
      .onConflict((conflict) =>
        conflict.columns(["firstUserId", "secondUserId"]).doNothing()
      )
  );

  for (const { email, name, wishes } of WISHLISTS) {
    const ownerId = yield* idOf(email);

    const existing = yield* execute(
      db.selectFrom("wishlists").select("id").where("ownerId", "=", ownerId)
    );

    if (existing.length > 0) {
      continue;
    }

    const wishlist = yield* first(
      yield* execute(
        db.insertInto("wishlists").values({ name, ownerId }).returning("id")
      ),
      `Wishlist of ${email}`
    );

    yield* execute(
      db
        .insertInto("wishes")
        .values(wishes.map((wish) => ({ ...wish, wishlistId: wishlist.id })))
    );
  }

  const reserved = yield* first(
    yield* execute(
      db
        .selectFrom("wishes")
        .innerJoin("wishlists", "wishlists.id", "wishes.wishlistId")
        .select("wishes.id")
        .where("wishlists.ownerId", "=", friendId)
        .where("wishes.title", "=", RESERVED_TITLE)
    ),
    `Wish ${RESERVED_TITLE}`
  );

  yield* execute(
    db
      .insertInto("reservations")
      .values({ userId, wishId: reserved.id })
      .onConflict((conflict) => conflict.column("wishId").doNothing())
  );
}).pipe(Effect.orDie);
