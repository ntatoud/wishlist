import { useMutation, useQuery } from "@tanstack/react-query";
import { Schema } from "effect";
import { XIcon } from "lucide-react";

import type { Circle } from "@wishlist/contracts/circles/circle";
import { CircleNotFound } from "@wishlist/contracts/circles/circle";
import type { Friend } from "@wishlist/contracts/friends/friend";
import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import { m } from "@wishlist/i18n/messages";
import { matchListQuery } from "@wishlist/ui-state";
import { Button } from "@wishlist/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { Skeleton } from "@wishlist/ui/skeleton";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { UserMark } from "#/modules/app/user-mark.tsx";
import { refetchCirclesOnSettled } from "#/modules/circles/refetch-circles.ts";

const isCircleNotFound = Schema.is(CircleNotFound);

const isFriendNotFound = Schema.is(FriendNotFound);

/** Takes a Friend out of the Circle; they stay a Friend. */
const useRemoveFromCircle = (
  { id, name: circle }: Circle,
  controller: ResponsiveDialogController
) => {
  const removal = useMutation(
    api.circles.removeFriend.mutationOptions(refetchCirclesOnSettled)
  );

  // Each removal handles its own outcome: `mutate`'s per-call callbacks
  // would run for the latest call alone.
  return async ({ displayName: name, handle }: Friend) => {
    try {
      await removal.mutateAsync({ params: { handle, id } });
      toast.success(m.circles_members_removed({ circle, name }));
    } catch (error) {
      if (isCircleNotFound(error)) {
        controller.close();
        toast.error(m.circles_gone());

        return;
      }

      // No longer a Friend: out of every Circle already.
      if (!isFriendNotFound(error)) {
        toast.error(m.circles_members_remove_failed({ circle, name }));
      }
    }
  };
};

const Members = ({
  circle,
  friends,
  remove,
}: {
  readonly circle: Circle;
  readonly friends: readonly Friend[];
  readonly remove: (friend: Friend) => Promise<void>;
}) => (
  <ul
    aria-label={circle.name}
    className="bg-card divide-y overflow-hidden rounded-2xl border"
  >
    {friends.map((friend) => (
      <li className="flex items-center gap-3 py-2 pr-2 pl-3" key={friend.id}>
        <UserMark
          aria-hidden
          displayName={friend.displayName}
          pictureHash={null}
          userId={friend.id}
        />
        <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
          <span className="truncate text-sm font-medium">
            {friend.displayName}
          </span>
          <span className="text-muted-foreground truncate text-sm">
            {m.common_handle({ handle: friend.handle })}
          </span>
        </span>
        <Button
          aria-label={m.circles_members_remove({
            circle: circle.name,
            name: friend.displayName,
          })}
          onClick={async () => {
            await remove(friend);
          }}
          size="icon"
          variant="ghost"
        >
          <XIcon aria-hidden />
        </Button>
      </li>
    ))}
  </ul>
);

// Mounted only while the dialog is open: each opening reads who is in it.
const CircleFriendsBody = ({
  circle,
  controller,
}: {
  readonly circle: Circle;
  readonly controller: ResponsiveDialogController;
}) => {
  const friends = useQuery(
    api.circles.friends.queryOptions({ input: { params: { id: circle.id } } })
  );

  const remove = useRemoveFromCircle(circle, controller);
  const { name } = circle;

  const retry = async () => {
    await friends.refetch();
  };

  return matchListQuery(friends, {
    Empty: () => (
      <p className="text-muted-foreground text-sm">
        {m.circles_members_empty({ name })}
      </p>
    ),
    Error: () => (
      <RetryAlert
        isRetrying={friends.isFetching}
        message={m.circles_members_load_failed({ name })}
        onRetry={retry}
      />
    ),
    Pending: () => (
      <>
        <output className="sr-only">
          {m.circles_members_loading({ name })}
        </output>
        <Skeleton aria-hidden="true" className="h-14 rounded-2xl" />
      </>
    ),
    Success: ({ data }) => (
      <Members circle={circle} friends={data} remove={remove} />
    ),
  });
};

/** The Friends in the Circle, each to take out of it. */
export const CircleFriendsDialog = ({
  circle,
  controller,
}: {
  readonly circle: Circle;
  readonly controller: ResponsiveDialogController;
}) => (
  <ResponsiveDialog controller={controller}>
    <ResponsiveDialogContent>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{circle.name}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          {m.circles_members_description({ name: circle.name })}
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <CircleFriendsBody circle={circle} controller={controller} />
    </ResponsiveDialogContent>
  </ResponsiveDialog>
);
