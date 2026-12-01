import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

// The driver reads a `date` as a Date at local midnight, which another time
// zone shifts by a day: Postgres prints it as text instead.
const columns = [
  "id",
  "name",
  "currency",
  "createdAt",
  sql<string | null>`to_char(event_date, 'YYYY-MM-DD')`.as("eventDate"),
] as const;

/** The live (not deleted) Wishlists of `ownerId`. */
const live = (ownerId: string) =>
  db
    .selectFrom("wishlists")
    .where("ownerId", "=", ownerId)
    .where("deletedAt", "is", null);

// `YYYY-MM-DD`, `null` to clear it; left out, the column keeps its value.
const EventDateField = Schema.optionalKey(Schema.NullOr(Schema.String));

const NewRow = Schema.Struct({
  currency: Schema.String,
  eventDate: EventDateField,
  name: Schema.String,
  ownerId: Schema.String,
});

/** What a rename, a change of currency or of event date writes. */
export const WishlistChanges = Schema.Struct({
  currency: Schema.optionalKey(Schema.String),
  eventDate: EventDateField,
  name: Schema.optionalKey(Schema.String),
});

const OwnedBy = Schema.Struct({ id: Schema.String, ownerId: Schema.String });

/** An update of the caller's live Wishlist `id`, or of no row. */
const liveOwned = ({ id, ownerId }: typeof OwnedBy.Type) =>
  db
    .updateTable("wishlists")
    .where("id", "=", id)
    .where("ownerId", "=", ownerId)
    .where("deletedAt", "is", null);

/** The queries that read `wishlists` and lock their Owner. */
const makeWishlistReadQueries = Effect.gen(function* makeWishlistReadQueries() {
  const execute = yield* executor;

  // While one Wishlist per User holds, the oldest is the only one.
  const liveOf = SqlSchema.findOneOption({
    Request: Schema.String,
    Result: Wishlist,
    execute: (ownerId) =>
      execute(live(ownerId).select(columns).orderBy("createdAt").limit(1)),
  });

  // Holds the Owner's row until the transaction ends, so two creates of one
  // User run one after the other and the second sees the first's Wishlist.
  const lockOwner = SqlSchema.void({
    Request: Schema.String,
    execute: (ownerId) =>
      execute(
        db
          .selectFrom("users")
          .select("id")
          .where("id", "=", ownerId)
          .forUpdate()
      ),
  });

  return {
    liveOf: (ownerId: string) => liveOf(ownerId).pipe(Effect.orDie),
    lockOwner: (ownerId: string) => lockOwner(ownerId).pipe(Effect.orDie),
  };
});

/** The queries that write `wishlists`. */
const makeWishlistWriteQueries = Effect.gen(
  function* makeWishlistWriteQueries() {
    const execute = yield* executor;

    const insert = SqlSchema.findOne({
      Request: NewRow,
      Result: Wishlist,
      execute: (values) =>
        execute(db.insertInto("wishlists").values(values).returning(columns)),
    });

    const update = SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...OwnedBy.fields,
        changes: WishlistChanges,
      }),
      Result: Wishlist,
      execute: ({ id, ownerId, changes }) =>
        execute(
          liveOwned({ id, ownerId })
            .set({ ...changes, updatedAt: new Date() })
            .returning(columns)
        ),
    });

    const softDelete = SqlSchema.findOneOption({
      Request: OwnedBy,
      Result: Schema.Struct({ id: Schema.String }),
      execute: ({ id, ownerId }) =>
        execute(
          liveOwned({ id, ownerId })
            .set({ deletedAt: new Date(), updatedAt: new Date() })
            .returning("id")
        ),
    });

    return {
      insert: (values: typeof NewRow.Type) => insert(values).pipe(Effect.orDie),
      softDelete: (owned: typeof OwnedBy.Type) =>
        softDelete(owned).pipe(Effect.orDie),
      update: (
        owned: typeof OwnedBy.Type,
        changes: typeof WishlistChanges.Type
      ) => update({ ...owned, changes }).pipe(Effect.orDie),
    };
  }
);

/**
 * The queries of `wishlists`. Each one sees only live Wishlists (not deleted)
 * of the given Owner. A SqlError, or a row that does not decode, is a defect.
 */
export const makeWishlistQueries = Effect.gen(function* makeWishlistQueries() {
  return {
    ...(yield* makeWishlistReadQueries),
    ...(yield* makeWishlistWriteQueries),
  };
});
