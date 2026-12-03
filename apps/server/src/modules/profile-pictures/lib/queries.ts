import { Effect, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { executor } from "@wishlist/effect-kysely/kysely";

import { db } from "#/modules/database/index.ts";

const Picture = Schema.Struct({
  bytes: Schema.Uint8Array,
  pictureHash: Schema.String,
  userId: Schema.String,
});

/** The queries of `user_pictures` and `users.picture_hash`. */
export const makePictureQueries = Effect.gen(function* makePictureQueries() {
  const execute = yield* executor;

  const upsertBytes = SqlSchema.void({
    Request: Picture,
    execute: ({ bytes, userId }) =>
      execute(
        db
          .insertInto("userPictures")
          .values({ bytes: Buffer.from(bytes), userId })
          .onConflict((conflict) =>
            conflict.column("userId").doUpdateSet({ bytes: Buffer.from(bytes) })
          )
      ),
  });

  const setHash = SqlSchema.void({
    Request: Picture,
    execute: ({ pictureHash, userId }) =>
      execute(
        db.updateTable("users").set({ pictureHash }).where("id", "=", userId)
      ),
  });

  // The bytes only while the hash is the User's current one.
  const bytesOf = SqlSchema.findOneOption({
    Request: Schema.Struct({ hash: Schema.String, userId: Schema.String }),
    Result: Schema.Struct({ bytes: Schema.Uint8Array }),
    execute: ({ hash, userId }) =>
      execute(
        db
          .selectFrom("userPictures")
          .innerJoin("users", "users.id", "userPictures.userId")
          .select("userPictures.bytes")
          .where("userPictures.userId", "=", userId)
          .where("users.pictureHash", "=", hash)
      ),
  });

  return {
    bytesOf: (userId: string, hash: string) =>
      bytesOf({ hash, userId }).pipe(Effect.orDie),
    setPicture: (picture: typeof Picture.Type) =>
      upsertBytes(picture).pipe(Effect.andThen(setHash(picture)), Effect.orDie),
  };
});
