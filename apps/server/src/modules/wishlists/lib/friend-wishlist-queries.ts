import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import {
  FriendWishlistHeader,
  FriendWishlistSummary,
} from "@wishlist/contracts/wishlists/friend-wishlist";
import { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";
import {
  seenBy,
  sharedWithAllFriendsColumn,
} from "#/modules/wishlists/lib/audience-queries.ts";
import { inV1Order, isPast, todayUtc } from "#/modules/wishlists/lib/order.ts";
import {
  eventDateColumn,
  liveWishlists,
} from "#/modules/wishlists/lib/queries.ts";
import { updatedSinceReserved } from "#/modules/wishlists/lib/reservation-queries.ts";
import { wishColumns } from "#/modules/wishlists/lib/wish-queries.ts";

/**
 * The live Wishes a Friend sees, neither deleted nor archived, each with its
 * Reservation, newest first: narrow it with a `where`.
 */
const wishesWithReservation = () =>
  db
    .selectFrom("wishes")
    .leftJoin("reservations", "reservations.wishId", "wishes.id")
    .leftJoin("users", "users.id", "reservations.userId")
    .select(wishColumns.map((column) => `wishes.${column}` as const))
    .select([
      "reservations.comment as reservationComment",
      "users.displayName as reserverDisplayName",
      "users.id as reserverId",
      updatedSinceReserved,
    ])
    .where("wishes.deletedAt", "is", null)
    .where("wishes.archivedAt", "is", null)
    // uuidv7 ids grow with time: they break a tie of `created_at`.
    .orderBy("wishes.createdAt", "desc")
    .orderBy("wishes.id", "desc");

/** The Secret Wishes a Friend sees, with who added each: narrow it with a `where`. */
export const secretWishesWithReservation = () =>
  wishesWithReservation()
    .innerJoin("users as adders", "adders.id", "wishes.addedById")
    .select(["adders.displayName as adderDisplayName", "adders.id as adderId"]);

/**
 * A Friend's Wish with who reserved it, before the caller is told apart: a
 * plain struct, to spread into a `FriendWish`.
 */
export const FriendWishRow = Schema.Struct({
  ...OwnedWish.fields,
  reservationComment: Schema.NullOr(Schema.String),
  reserverDisplayName: Schema.NullOr(Schema.String),
  reserverId: Schema.NullOr(Schema.String),
  updatedSinceReserved: Schema.NullOr(Schema.Boolean),
});

/** A Secret Wish's row: a Friend's Wish, and who added it. */
export const SecretWishRow = Schema.Struct({
  ...FriendWishRow.fields,
  adderDisplayName: Schema.String,
  adderId: Schema.String,
});

/** `viewerId`, reading the Wishlists of `ownerId`, a Friend of theirs. */
const Viewer = Schema.Struct({
  ownerId: Schema.String,
  viewerId: Schema.String,
});

/** As `Viewer`, on `today`, a `YYYY-MM-DD` date. */
const OwnerOn = Schema.Struct({ ...Viewer.fields, today: Schema.String });

/** The live Wishlists of `ownerId` in `viewerId`'s Audience. */
const seenWishlists = ({ ownerId, viewerId }: typeof OwnerOn.Type) =>
  liveWishlists(ownerId).where(seenBy(viewerId));

/**
 * The first Wishlist `viewerId` sees of `ownerId` in V1's order on `today`:
 * narrow it with a `where`.
 */
const firstHeader = (owner: typeof OwnerOn.Type) =>
  seenWishlists(owner)
    .select(["id", "name", "currency", sharedWithAllFriendsColumn])
    .$call(inV1Order(owner.today))
    .limit(1);

/**
 * The queries of a Friend's Wishlists: those whose Audience holds the
 * viewer, a Friend of their Owner. A SqlError, or a row that does not decode, is a defect.
 */
export const makeFriendWishlistQueries = Effect.gen(
  function* makeFriendWishlistQueries() {
    const execute = yield* executor;

    const liveWishlistsOf = SqlSchema.findAll({
      Request: OwnerOn,
      Result: FriendWishlistSummary,
      execute: (owner) =>
        execute(
          seenWishlists(owner)
            .select([
              "id",
              "name",
              "currency",
              eventDateColumn,
              isPast(owner.today),
              sharedWithAllFriendsColumn,
            ])
            .$call(inV1Order(owner.today))
        ),
    });

    const firstLiveWishlistOf = SqlSchema.findOneOption({
      Request: OwnerOn,
      Result: FriendWishlistHeader,
      execute: (owner) => execute(firstHeader(owner)),
    });

    const liveWishlistOf = SqlSchema.findOneOption({
      Request: Schema.Struct({ ...OwnerOn.fields, id: Schema.String }),
      Result: FriendWishlistHeader,
      execute: ({ id, ...owner }) =>
        execute(firstHeader(owner).where("id", "=", id)),
    });

    // Neither deleted nor archived: an archived Wish has left the Wishlist.
    const visibleWishesOf = SqlSchema.findAll({
      Request: Schema.String,
      Result: FriendWishRow,
      execute: (wishlistId) =>
        execute(
          wishesWithReservation()
            .where("wishes.wishlistId", "=", wishlistId)
            .where("wishes.addedById", "is", null)
        ),
    });

    const secretWishesOf = SqlSchema.findAll({
      Request: Schema.String,
      Result: SecretWishRow,
      execute: (wishlistId) =>
        execute(
          secretWishesWithReservation().where(
            "wishes.wishlistId",
            "=",
            wishlistId
          )
        ),
    });

    /** Runs `query` for the Wishlists `viewer.viewerId` sees, on today's date. */
    const onToday = <A, E, R>(
      viewer: typeof Viewer.Type,
      query: (owner: typeof OwnerOn.Type) => Effect.Effect<A, E, R>
    ) =>
      todayUtc.pipe(
        Effect.flatMap((today) => query({ ...viewer, today })),
        Effect.orDie
      );

    return {
      firstLiveWishlistOf: (viewer: typeof Viewer.Type) =>
        onToday(viewer, firstLiveWishlistOf),
      liveWishlistOf: ({
        id,
        ...viewer
      }: typeof Viewer.Type & { readonly id: string }) =>
        onToday(viewer, (owner) => liveWishlistOf({ ...owner, id })),
      liveWishlistsOf: (viewer: typeof Viewer.Type) =>
        onToday(viewer, liveWishlistsOf),
      secretWishesOf: (wishlistId: string) =>
        secretWishesOf(wishlistId).pipe(Effect.orDie),
      visibleWishesOf: (wishlistId: string) =>
        visibleWishesOf(wishlistId).pipe(Effect.orDie),
    };
  }
);
