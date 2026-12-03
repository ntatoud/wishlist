import type { QueryClient } from "@tanstack/react-query";

import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";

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
export const wishMutationOptions = (failed: string, done?: () => void) => ({
  onError: () => {
    toast.error(failed);
  },
  // Only the context matters: the data, variables and result are whatever
  // the mutation's are.
  onSuccess: async (
    ...[_data, _variables, _result, context]: readonly [
      unknown,
      unknown,
      unknown,
      { readonly client: QueryClient },
    ]
  ) => {
    done?.();
    await refetchWishes(context);
  },
});
