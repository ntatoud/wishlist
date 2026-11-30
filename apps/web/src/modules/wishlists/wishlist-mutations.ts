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
