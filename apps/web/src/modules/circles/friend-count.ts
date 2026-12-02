import { m } from "@wishlist/i18n/messages";

/** How many Friends a Circle holds, in words. */
export const friendCount = (count: number): string => {
  if (count === 0) {
    return m.circles_friend_count_none();
  }

  if (count === 1) {
    return m.circles_friend_count_one();
  }

  return m.circles_friend_count_many({ count });
};
