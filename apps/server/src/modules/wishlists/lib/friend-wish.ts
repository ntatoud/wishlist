import {
  FriendSecretWish,
  FriendWish,
} from "@wishlist/contracts/wishlists/friend-wishlist";

import type {
  FriendWishRow,
  SecretWishRow,
} from "#/modules/wishlists/lib/friend-wishlist-queries.ts";

/** The fields of a Wish as `userId` sees it: only the reserver is told it changed. */
const friendWishFields = (
  userId: string,
  {
    reservationComment,
    reserverDisplayName,
    reserverId,
    updatedSinceReserved,
    ...wish
  }: typeof FriendWishRow.Type
) => {
  const isMine = reserverId === userId;

  return {
    ...wish,
    reservation:
      reserverId === null || reserverDisplayName === null
        ? null
        : {
            comment: reservationComment,
            isMine,
            reserver: { displayName: reserverDisplayName, id: reserverId },
            updatedSinceReserved: isMine && updatedSinceReserved === true,
          },
  };
};

/** A Wish of the Owner as `userId`, their Friend, sees it. */
export const friendWish = (userId: string, row: typeof FriendWishRow.Type) =>
  FriendWish.make(friendWishFields(userId, row));

/** A Secret Wish as `userId`, a Friend of the Owner, sees it. */
export const friendSecretWish = (
  userId: string,
  { adderDisplayName, adderId, ...row }: typeof SecretWishRow.Type
) =>
  FriendSecretWish.make({
    ...friendWishFields(userId, row),
    addedBy: { displayName: adderDisplayName, id: adderId },
    isMine: adderId === userId,
  });
