import { Schema } from "effect";
import { HttpApiSchema } from "effect/http-api";

/** The side, in pixels, of every Profile picture: a square. */
export const PROFILE_PICTURE_SIZE = 256;

/** The most bytes a Profile picture may hold (ADR 0012): 200 KB. */
export const PROFILE_PICTURE_MAX_BYTES = 204_800;

/** The media type of every Profile picture. */
export const PROFILE_PICTURE_TYPE = "image/webp";

/** A Profile picture's bytes: a WebP body, sent and answered as its raw bytes. */
export const ProfilePictureBytes = Schema.Uint8Array.pipe(
  HttpApiSchema.asUint8Array({ contentType: PROFILE_PICTURE_TYPE })
);

/** The hash of a User's Profile picture, which its URL carries; `null` for none. */
export const PictureHash = Schema.NullOr(Schema.String);

/** The hash of the User's Profile picture, which its URL carries. */
export const ProfilePictureHash = Schema.Struct({ pictureHash: Schema.String });

/** The body is not a WebP, by its first bytes. */
export const PictureNotWebp = Schema.TaggedStruct("PictureNotWebp", {});

/** The WebP is not `PROFILE_PICTURE_SIZE` pixels on each side. */
export const PictureWrongSize = Schema.TaggedStruct("PictureWrongSize", {});

/** The WebP holds more than `PROFILE_PICTURE_MAX_BYTES`. */
export const PictureTooLarge = Schema.TaggedStruct("PictureTooLarge", {});

/** The User has no Profile picture, or another one than the hash names. */
export const PictureNotFound = Schema.TaggedStruct("PictureNotFound", {});

/** The path the API serves a User's Profile picture at, by its hash. */
export const profilePicturePath = (userId: string, pictureHash: string) =>
  `/api/users/${encodeURIComponent(userId)}/picture/${encodeURIComponent(pictureHash)}`;
