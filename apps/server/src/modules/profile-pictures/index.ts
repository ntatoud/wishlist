import { Layer } from "effect";

import { ProfilePicturesHandlers } from "#/modules/profile-pictures/lib/handlers.ts";
import { ProfilePictures } from "#/modules/profile-pictures/lib/service.ts";

/**
 * The Profile picture endpoint of the `Api`: anyone reads one by its hash.
 * Requires the database. Nothing outside this module imports its `lib/`.
 */
export const ProfilePicturesModule = ProfilePicturesHandlers.pipe(
  Layer.provide(ProfilePictures.layer)
);

/** Sets and removes a User's Profile picture; the `me` module serves both. */
export { ProfilePictures } from "#/modules/profile-pictures/lib/service.ts";

/** The queries of Profile pictures; the Data export reads the current one. */
export { makePictureQueries } from "#/modules/profile-pictures/lib/queries.ts";

/** Refuses a picture body over the limit before it is read. */
export { PictureBodyLimitLive } from "#/modules/profile-pictures/lib/body-limit.ts";

/** Gives each of the Users a seed Profile picture; `pnpm db:seed` runs it. */
export { seedProfilePictures } from "#/modules/profile-pictures/lib/seed.ts";
