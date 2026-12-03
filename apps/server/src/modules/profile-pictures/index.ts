import { Layer } from "effect";

import { PictureBodyLimitLive } from "#/modules/profile-pictures/lib/body-limit.ts";
import { ProfilePicturesHandlers } from "#/modules/profile-pictures/lib/handlers.ts";
import { ProfilePictures } from "#/modules/profile-pictures/lib/service.ts";

/**
 * The Profile picture endpoints of the `Api`: a User sets their own, anyone
 * reads one by its hash. Requires the database and `AuthenticatedLive`.
 * Nothing outside this module imports its `lib/`.
 */
export const ProfilePicturesModule = ProfilePicturesHandlers.pipe(
  Layer.provide([ProfilePictures.layer, PictureBodyLimitLive])
);

/** Gives each of the Users a seed Profile picture; `pnpm db:seed` runs it. */
export { seedProfilePictures } from "#/modules/profile-pictures/lib/seed.ts";
