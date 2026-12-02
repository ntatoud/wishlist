import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@wishlist/ui/alert-dialog";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { refetchMine } from "#/modules/wishlists/wishlist-mutations.ts";

/**
 * Asks before deleting the Wishlist, which its Owner never sees again. Once
 * deleted, back to `/`: the Wishlist's own page has nothing left to show.
 */
export const DeleteDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: AlertDialogController;
}) => {
  const navigate = useNavigate();

  const remove = useMutation(
    api.wishlists.delete.mutationOptions({
      onError: () => {
        toast.error(m.wishlists_delete_failed());
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        controller.close();
        // Leave first: read again, the list would show this page not found.
        await navigate({ to: "/" });
        await refetchMine(context);
      },
    })
  );

  return (
    <AlertDialog controller={controller}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {m.wishlists_delete_title({ name: wishlist.name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {m.wishlists_delete_description()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.wishlists_delete_cancel()}</AlertDialogCancel>
          <AlertDialogAction
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate({ params: { id: wishlist.id } });
            }}
            variant="destructive"
          >
            {m.wishlists_delete()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
