import { Layer } from "effect";

import { Users } from "#/modules/auth/index.ts";
import { MeHandlers } from "#/modules/me/lib/handlers.ts";
import {
  PictureBodyLimitLive,
  ProfilePictures,
} from "#/modules/profile-pictures/index.ts";

/**
 * The signed-in User's endpoints of the `Api`, under `/api/me`. It holds no
 * service of its own: it serves the auth module's `Users` and the
 * profile-pictures module's `ProfilePictures`. Requires the database,
 * `withAuth` around the Api routes, and `AuthenticatedLive`.
 */
export const MeModule = MeHandlers.pipe(
  Layer.provide([Users.layer, ProfilePictures.layer, PictureBodyLimitLive])
);
