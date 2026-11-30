import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";
import { sql } from "kysely";

import { OwnedWish } from "@wishlist/contracts/wishlists/wish";
import type { WishInput } from "@wishlist/contracts/wishlists/wish";
import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const columns = [
  "id",
  "title",
  "url",
  "imageUrl",
  "price",
  "note",
  "createdAt",
  "contentUpdatedAt",
] as const;

const Content = Schema.Struct({
  imageUrl: Schema.NullOr(Schema.String),
  note: Schema.NullOr(Schema.String),
  price: Schema.NullOr(Schema.Finite),
  title: Schema.String,
  url: Schema.NullOr(Schema.String),
});

/** The ids of the live Wishlists of `ownerId`. */
const liveWishlistsOf = (ownerId: string) =>
  db
    .selectFrom("wishlists")
    .select("id")
    .where("ownerId", "=", ownerId)
    .where("deletedAt", "is", null);

const OwnedBy = Schema.Struct({ id: Schema.String, ownerId: Schema.String });

/** An update of the live Wish `id` on a live Wishlist of `ownerId`, or of no row. */
const liveOwned = ({ id, ownerId }: typeof OwnedBy.Type) =>
  db
    .updateTable("wishes")
    .where("id", "=", id)
    .where("deletedAt", "is", null)
    .where("wishlistId", "in", liveWishlistsOf(ownerId));

/**
 * The queries of the Wishes of an Owner. Each one sees only live Wishes (not
 * deleted) on live Wishlists of the given Owner. A SqlError, or a row that
 * does not decode, is a defect.
 */
export const makeWishQueries = Effect.gen(function* makeWishQueries() {
  const execute = yield* executor;

  const ownedWishlist = SqlSchema.findOneOption({
    Request: OwnedBy,
    Result: Schema.Struct({ id: Schema.String }),
    execute: ({ id, ownerId }) =>
      execute(liveWishlistsOf(ownerId).where("id", "=", id)),
  });

  const liveOf = SqlSchema.findAll({
    Request: Schema.String,
    Result: OwnedWish,
    execute: (wishlistId) =>
      execute(
        db
          .selectFrom("wishes")
          .select(columns)
          .where("wishlistId", "=", wishlistId)
          .where("deletedAt", "is", null)
          .where("archivedAt", "is", null)
          // uuidv7 ids grow with time: they break a tie of `created_at`.
          .orderBy("createdAt", "desc")
          .orderBy("id", "desc")
      ),
  });

  const insert = SqlSchema.findOne({
    Request: Schema.Struct({ ...Content.fields, wishlistId: Schema.String }),
    Result: OwnedWish,
    execute: (values) =>
      execute(db.insertInto("wishes").values(values).returning(columns)),
  });

  const update = SqlSchema.findOneOption({
    Request: Schema.Struct({ ...OwnedBy.fields, content: Content }),
    Result: OwnedWish,
    execute: ({ id, ownerId, content }) =>
      execute(
        liveOwned({ id, ownerId })
          .set({
            ...content,
            // Compared with the row before this update: a write of the same
            // content leaves the time a reserver was last told about alone.
            contentUpdatedAt: sql<Date>`case when (title, url, image_url, price, note) is distinct from (${content.title}::text, ${content.url}::text, ${content.imageUrl}::text, ${content.price}::integer, ${content.note}::text) then now() else content_updated_at end`,
            updatedAt: new Date(),
          })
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
    insert: (wishlistId: string, content: typeof WishInput.Type) =>
      insert({ ...content, wishlistId }).pipe(Effect.orDie),
    liveOf: (wishlistId: string) => liveOf(wishlistId).pipe(Effect.orDie),
    ownedWishlist: (owned: typeof OwnedBy.Type) =>
      ownedWishlist(owned).pipe(Effect.orDie),
    softDelete: (owned: typeof OwnedBy.Type) =>
      softDelete(owned).pipe(Effect.orDie),
    update: (owned: typeof OwnedBy.Type, content: typeof WishInput.Type) =>
      update({ ...owned, content }).pipe(Effect.orDie),
  };
});
