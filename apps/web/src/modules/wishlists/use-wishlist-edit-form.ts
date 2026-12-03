import { useQueryClient } from "@tanstack/react-query";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { useEditForm } from "#/modules/app/use-edit-form.ts";
import type { EditFormOptions } from "#/modules/app/use-edit-form.ts";
import { refetchWishlists } from "#/modules/wishlists/wishlist-mutations.ts";

/** The props of a dialog that edits one thing of the Wishlist. */
export interface WishlistEditDialogProps {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController;
}

/**
 * `useEditForm` for a change to a Wishlist: once saved, `/` and
 * `/wishlists/<id>` read the User's Wishlists again, before the dialog closes.
 */
export const useWishlistEditForm = <Values, Decoded, Saved>({
  save,
  ...options
}: EditFormOptions<Values, Decoded, Saved>) => {
  const client = useQueryClient();

  return useEditForm({
    ...options,
    save: async (decoded) => {
      const saved = await save(decoded);
      await refetchWishlists({ client });

      return saved;
    },
  });
};
