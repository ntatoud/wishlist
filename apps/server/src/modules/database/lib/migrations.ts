import { Effect } from "effect";
import { Migrator } from "effect/sql";

import { createUsersAndAuth } from "#/modules/database/lib/migrations/0001-create-users-and-auth.ts";
import { addUserRole } from "#/modules/database/lib/migrations/0002-add-user-role.ts";
import { createWishlists } from "#/modules/database/lib/migrations/0003-create-wishlists.ts";
import { createFriendships } from "#/modules/database/lib/migrations/0004-create-friendships.ts";
import { createWishes } from "#/modules/database/lib/migrations/0005-create-wishes.ts";
import { createReservations } from "#/modules/database/lib/migrations/0006-create-reservations.ts";
import { createFeatureFlags } from "#/modules/database/lib/migrations/0007-create-feature-flags.ts";
import { addWishlistEventDate } from "#/modules/database/lib/migrations/0008-add-wishlist-event-date.ts";
import { createCircles } from "#/modules/database/lib/migrations/0009-create-circles.ts";
import { addWishlistAudience } from "#/modules/database/lib/migrations/0010-add-wishlist-audience.ts";
import { addSecretWishes } from "#/modules/database/lib/migrations/0011-add-secret-wishes.ts";
import { keepSecretWishesOfDeletedUsers } from "#/modules/database/lib/migrations/0012-keep-secret-wishes-of-deleted-users.ts";
import { eraseSecretWishNotesOfDeletedUsers } from "#/modules/database/lib/migrations/0013-erase-secret-wish-notes-of-deleted-users.ts";
import { createUserPictures } from "#/modules/database/lib/migrations/0014-create-user-pictures.ts";

// Listed by hand, not read from the file system: the server is bundled into the
// web app, where the migration files do not exist at runtime. A key is
// `<id>_<name>`; ids run from 1 with no gap.
export const migrations = Migrator.fromRecord({
  "0001_create_users_and_auth": createUsersAndAuth,
  "0002_add_user_role": addUserRole,
  "0003_create_wishlists": createWishlists,
  "0004_create_friendships": createFriendships,
  "0005_create_wishes": createWishes,
  "0006_create_reservations": createReservations,
  "0007_create_feature_flags": createFeatureFlags,
  "0008_add_wishlist_event_date": addWishlistEventDate,
  "0009_create_circles": createCircles,
  "0010_add_wishlist_audience": addWishlistAudience,
  "0011_add_secret_wishes": addSecretWishes,
  "0012_keep_secret_wishes_of_deleted_users": keepSecretWishesOfDeletedUsers,
  "0013_erase_secret_wish_notes_of_deleted_users":
    eraseSecretWishNotesOfDeletedUsers,
  "0014_create_user_pictures": createUserPictures,
});

const runMigrations = Migrator.make({});

/** Applies every pending migration on the SqlClient in context. */
export const migrate = runMigrations({ loader: migrations }).pipe(
  Effect.asVoid
);
