import type { QueryClient } from "@tanstack/react-query";

import { api } from "#/lib/api.ts";
import { settleOptions } from "#/modules/app/settle-options.ts";

/**
 * Called by the `onSuccess` of every mutation of a Wishlist, with its
 * context: `/` and `/wishlists/<id>` read the User's Wishlists again.
 */
export const refetchWishlists = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await client.invalidateQueries({ queryKey: api.wishlists.list.key() });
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

/**
 * The options of a mutation of a Wish: an error shows `failed`; a success
 * runs `done`, such as closing its dialog, then reads the Wishes again.
 */
export const wishMutationOptions = (failed: string, done?: () => void) =>
  settleOptions({
    failed,
    settle: async (context) => {
      done?.();
      await refetchWishes(context);
    },
  });
