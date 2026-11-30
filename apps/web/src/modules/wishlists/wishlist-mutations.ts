import type { QueryClient } from "@tanstack/react-query";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";

import { api } from "#/lib/api.ts";

/** What a dialog that changes the Wishlist takes from `WishlistMenu`. */
export interface WishlistDialogProps {
  readonly wishlist: Wishlist;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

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
