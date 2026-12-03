import { HttpApiMiddleware, HttpApiSchema } from "effect/http-api";

import { HTTP_PAYLOAD_TOO_LARGE } from "#/http-status.ts";
import { PictureTooLarge } from "#/profile-pictures/profile-picture.ts";

/** Too large for a Profile picture: 413 `PictureTooLarge`. */
export const tooLarge = PictureTooLarge.pipe(
  HttpApiSchema.status(HTTP_PAYLOAD_TOO_LARGE)
);

/**
 * Bounds an upload's body before it is read: a `content-length` over
 * `PROFILE_PICTURE_MAX_BYTES` answers 413 `PictureTooLarge` unread, and a
 * body sent without one is read no further than that.
 */
export class PictureBodyLimit extends HttpApiMiddleware.Service<PictureBodyLimit>()(
  "@wishlist/contracts/profile-pictures/PictureBodyLimit",
  { error: tooLarge }
) {}
