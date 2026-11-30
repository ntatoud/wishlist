import type { QueryClient } from "@tanstack/react-query";

import { api } from "#/lib/api.ts";

/**
 * Called by the `onSuccess` of every mutation of the Wishlist, with its
 * context: My Wishlist reads it again.
 */
export const refetchMine = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await client.invalidateQueries({ queryKey: api.wishlists.mine.key() });
};

/**
 * Called by the `onSuccess` of every mutation of a Wish, with its context:
 * the Wishes of My Wishlist and its History are read again, since archiving
 * and restoring move a Wish from one to the other.
 */
export const refetchWishes = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await Promise.all([
    client.invalidateQueries({ queryKey: api.wishlists.wishes.key() }),
    client.invalidateQueries({ queryKey: api.wishlists.history.key() }),
  ]);
};
