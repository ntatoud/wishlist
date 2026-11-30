import type { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";

/** The Wishes of a Friend's Wishlist, split by Reservation, each in its order. */
export const splitByReservation = (wishes: readonly FriendWish[]) => ({
  available: wishes.filter(({ reservation }) => reservation === null),
  reserved: wishes.filter(({ reservation }) => reservation !== null),
});
