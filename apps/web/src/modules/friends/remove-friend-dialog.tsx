import { useMutation, useQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { Schema } from "effect";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@wishlist/ui/alert-dialog";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";
import { Button } from "@wishlist/ui/button";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { friendWishlistQuery } from "#/modules/friends/friend-wishes.ts";

const isFriendNotFound = Schema.is(FriendNotFound);

/** The Friend to remove: their name for the words, their Handle for the API. */
export interface RemovedFriend {
  readonly displayName: string;
  readonly handle: string;
}

/**
 * What removing the Friend cancels. Only the caller's own Reservations are
 * counted: theirs on the caller's Wishes are never told apart.
 */
const warningOf = (reservations: number, name: string) => {
  if (reservations === 0) {
    return m.friends_remove_warning_none({ name });
  }

  if (reservations === 1) {
    return m.friends_remove_warning_one({ name });
  }

  return m.friends_remove_warning_many({ count: reservations, name });
};

// Mounted only while the dialog is open: the count is read on each opening.
const RemoveFriendBody = ({
  controller,
  friend: { displayName: name, handle },
  onRemoved,
}: {
  readonly controller: AlertDialogController;
  readonly friend: RemovedFriend;
  readonly onRemoved?: (() => Promise<void>) | undefined;
}) => {
  const removal = useQuery(
    api.friends.removal.queryOptions({
      // Dropped once the dialog closes: a reopening never shows an old count.
      gcTime: 0,
      input: { params: { handle } },
    })
  );

  // Removed, or already gone: either way they are no longer Friends.
  const settle = async ({ client }: { readonly client: QueryClient }) => {
    controller.close();
    toast.success(m.friends_removed({ name }));
    await onRemoved?.();
    client.removeQueries({ queryKey: friendWishlistQuery(handle).queryKey });
    await client.invalidateQueries({ queryKey: api.friends.list.key() });
  };

  const remove = useMutation(
    api.friends.remove.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isFriendNotFound(error)) {
          await settle(context);

          return;
        }

        toast.error(m.friends_remove_failed({ name }));
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await settle(context);
      },
    })
  );

  // A count that failed to load still leaves a true, vaguer warning.
  const warning = matchQuery(removal, {
    Error: () => m.friends_remove_warning(),
    Pending: () => m.friends_remove_loading(),
    Success: ({ data }) => warningOf(data.reservations, name),
  });

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{m.friends_remove_title({ name })}</AlertDialogTitle>
        <AlertDialogDescription aria-busy={removal.isPending}>
          {warning}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{m.common_cancel()}</AlertDialogCancel>
        <Button
          disabled={removal.isPending || remove.isPending}
          onClick={() => {
            remove.mutate({ params: { handle } });
          }}
          variant="destructive"
        >
          {m.friends_remove_confirm()}
        </Button>
      </AlertDialogFooter>
    </>
  );
};

/**
 * Asks before ending the Friendship, saying which Reservations go with it.
 * Once removed, `onRemoved` runs before the Friend's Wishlist is forgotten:
 * a page showing it leaves first.
 */
export const RemoveFriendDialog = ({
  controller,
  friend,
  onRemoved,
}: {
  readonly controller: AlertDialogController;
  readonly friend: RemovedFriend;
  readonly onRemoved?: (() => Promise<void>) | undefined;
}) => (
  <AlertDialog controller={controller}>
    <AlertDialogContent>
      <RemoveFriendBody
        controller={controller}
        friend={friend}
        onRemoved={onRemoved}
      />
    </AlertDialogContent>
  </AlertDialog>
);
