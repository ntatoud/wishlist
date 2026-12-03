import { useMutation, useQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { Schema } from "effect";
import { BookmarkXIcon } from "lucide-react";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { AlertDialog, AlertDialogContent } from "@wishlist/ui/alert-dialog";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { ConfirmPanel } from "#/modules/app/confirm-panel.tsx";
import { settleOptions } from "#/modules/app/settle-options.ts";
import { refetchCircles } from "#/modules/circles/refetch-circles.ts";
import { friendWishlistsQuery } from "#/modules/friends/friend-wishes.ts";
import type { NamedFriend } from "#/modules/friends/named-friend.ts";

const isFriendNotFound = Schema.is(FriendNotFound);

/**
 * The caller's own Reservations that removing the Friend cancels: none, one
 * or a count. Theirs on the caller's Wishes are never counted.
 */
const mineOf = (reservations: number, name: string): readonly string[] => {
  if (reservations === 0) {
    return [];
  }

  if (reservations === 1) {
    return [m.friends_remove_warning_mine_one({ name })];
  }

  return [m.friends_remove_warning_mine_many({ count: reservations, name })];
};

const removeFriendOptions = (
  controller: AlertDialogController,
  { displayName: name, handle }: NamedFriend,
  onRemoved: (() => Promise<void>) | undefined
) => {
  // Removed, or already gone: either way they are no longer Friends.
  const settle = async ({ client }: { readonly client: QueryClient }) => {
    controller.close();
    toast.success(m.friends_removed({ name }));
    await onRemoved?.();
    // Their Wishlists are out of reach: the list, and every one opened.
    client.removeQueries({ queryKey: friendWishlistsQuery(handle).queryKey });
    client.removeQueries({
      queryKey: api.wishlists.openFriendWishlist.key(),
    });
    await client.invalidateQueries({ queryKey: api.friends.list.key() });
    // The server took them out of every Circle.
    await refetchCircles({ client });
  };

  return api.friends.remove.mutationOptions(
    settleOptions({
      failed: m.friends_remove_failed({ name }),
      isGone: isFriendNotFound,
      settle,
    })
  );
};

const CancelledReservations = ({
  lines,
  pending,
}: {
  readonly lines: readonly string[];
  readonly pending: boolean;
}) => (
  <ul
    aria-busy={pending}
    className="bg-muted/60 text-muted-foreground flex flex-col gap-2 rounded-2xl p-3 text-sm"
  >
    {lines.map((line) => (
      <li className="flex gap-2" key={line}>
        <BookmarkXIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>{line}</span>
      </li>
    ))}
  </ul>
);

// Mounted only while the dialog is open: the count is read on each opening.
const RemoveFriendBody = ({
  friend: { displayName: name, handle },
  pending,
  onConfirm,
}: {
  readonly friend: NamedFriend;
  readonly pending: boolean;
  readonly onConfirm: () => void;
}) => {
  const removal = useQuery(
    api.friends.removal.queryOptions({
      // Dropped once the dialog closes: a reopening never shows an old count.
      gcTime: 0,
      input: { params: { handle } },
    })
  );

  // One line per kind of Reservation cancelled. A count that failed to load
  // still leaves a true, vaguer line.
  const cancelled = matchQuery(removal, {
    Error: () => [m.friends_remove_warning()],
    Pending: () => [m.friends_remove_loading()],
    Success: ({ data }) => [
      ...mineOf(data.reservations, name),
      m.friends_remove_warning_theirs({ name }),
    ],
  });

  return (
    <ConfirmPanel
      confirm={m.friends_remove_confirm()}
      description={m.friends_remove_warning_friendship()}
      details={
        <CancelledReservations lines={cancelled} pending={removal.isPending} />
      }
      onConfirm={onConfirm}
      pending={pending || removal.isPending}
      title={m.friends_remove_title({ name })}
    />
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
  readonly friend: NamedFriend;
  readonly onRemoved?: (() => Promise<void>) | undefined;
}) => {
  // Held here, not in the body, which unmounts on close: a removal still
  // under way keeps the button disabled when the dialog opens again.
  const remove = useMutation(
    removeFriendOptions(controller, friend, onRemoved)
  );

  return (
    <AlertDialog controller={controller}>
      <AlertDialogContent>
        <RemoveFriendBody
          friend={friend}
          onConfirm={() => {
            remove.mutate({ params: { handle: friend.handle } });
          }}
          pending={remove.isPending}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
};
