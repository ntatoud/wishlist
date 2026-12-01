import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { executor } from "@wishlist/effect-kysely/kysely";
import { dying } from "@wishlist/effect-kysely/query";

import { db } from "#/modules/database/index.ts";

const columns = ["id", "name", "currency", "createdAt"] as const;

/** The live (not deleted) Wishlists of `ownerId`. */
const live = (ownerId: string) =>
  db
    .selectFrom("wishlists")
    .where("ownerId", "=", ownerId)
    .where("deletedAt", "is", null);

const NewRow = Schema.Struct({
  currency: Schema.String,
  name: Schema.String,
  ownerId: Schema.String,
});

/** What a rename or a change of currency writes. */
export const WishlistChanges = Schema.Struct({
  currency: Schema.optionalKey(Schema.String),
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

/**
 * The queries of `wishlists`. Each one sees only live Wishlists (not deleted)
 * of the given Owner. A SqlError, or a row that does not decode, is a defect.
 */
export const makeWishlistQueries = Effect.gen(function* makeWishlistQueries() {
  const execute = yield* executor;

  // While one Wishlist per User holds, the oldest is the only one.
  const liveOf = dying(
    SqlSchema.findOneOption({
      Request: Schema.String,
      Result: Wishlist,
      execute: (ownerId) =>
        execute(live(ownerId).select(columns).orderBy("createdAt").limit(1)),
    })
  );

  // Holds the Owner's row until the transaction ends, so two creates of one
  // User run one after the other and the second sees the first's Wishlist.
  const lockOwner = dying(
    SqlSchema.void({
      Request: Schema.String,
      execute: (ownerId) =>
        execute(
          db
            .selectFrom("users")
            .select("id")
            .where("id", "=", ownerId)
            .forUpdate()
        ),
    })
  );

  const insert = dying(
    SqlSchema.findOne({
      Request: NewRow,
      Result: Wishlist,
      execute: (values) =>
        execute(db.insertInto("wishlists").values(values).returning(columns)),
    })
  );

  const update = dying(
    SqlSchema.findOneOption({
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
    })
  );

  const softDelete = dying(
    SqlSchema.findOneOption({
      Request: OwnedBy,
      Result: Schema.Struct({ id: Schema.String }),
      execute: ({ id, ownerId }) =>
        execute(
          liveOwned({ id, ownerId })
            .set({ deletedAt: new Date(), updatedAt: new Date() })
            .returning("id")
        ),
    })
  );

  return {
    insert,
    liveOf,
    lockOwner,
    softDelete,
    update: (
      owned: typeof OwnedBy.Type,
      changes: typeof WishlistChanges.Type
    ) => update({ ...owned, changes }),
  };
});
