import { Layer } from "effect";

import { UsersHandlers } from "#/modules/users/lib/handlers.ts";
import { Users } from "#/modules/users/lib/service.ts";

/**
 * The users endpoints of the `Api`, for an Admin. Requires the database and
 * `AuthenticatedLive`. Nothing outside this module imports its `lib/`.
 */
export const UsersModule = UsersHandlers.pipe(Layer.provide(Users.layer));
