import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Array as Arr, DateTime, Option } from "effect";
import { ChevronRightIcon, UsersIcon } from "lucide-react";

import type { Friend } from "@wishlist/contracts/friends/friend";
import { matchQuery } from "@wishlist/ui-state";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import { Button } from "@wishlist/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";

const SKELETON_ROWS = [0, 1, 2] as const;

const Friends = ({ friends }: { readonly friends: readonly Friend[] }) => {
  if (Arr.isReadonlyArrayEmpty(friends)) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UsersIcon aria-hidden />
          </EmptyMedia>
          <EmptyTitle>No Friends yet</EmptyTitle>
          <EmptyDescription>
            Send your Invite link above: whoever accepts it becomes your Friend.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ul className="divide-y rounded-xl border">
      {friends.map((friend) => (
        <li key={friend.id}>
          <Link
            className="hover:bg-muted flex items-center gap-3 p-3"
            params={{ friendId: friend.id }}
            to="/friends/$friendId"
          >
            <Avatar>
              <AvatarFallback>{friend.displayName.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{friend.displayName}</span>
              <span className="text-muted-foreground text-xs">
                Friends since{" "}
                <time dateTime={DateTime.formatIso(friend.friendsSince)}>
                  {DateTime.toDate(friend.friendsSince).toLocaleDateString()}
                </time>
              </span>
            </span>
            <ChevronRightIcon
              aria-hidden
              className="text-muted-foreground size-4"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
};

/** The User's Friends; tapping one opens their Wishlist. */
export const FriendsList = () => {
  const friends = useQuery(api.friends.list.queryOptions());

  const retry = async () => {
    await friends.refetch();
  };

  return matchQuery(friends, {
    Error: () => (
      <p
        className="text-destructive flex items-center gap-2 text-sm"
        role="alert"
      >
        <span>Could not load your Friends.</span>
        <Button
          disabled={friends.isFetching}
          onClick={retry}
          size="sm"
          variant="link"
        >
          Try again
        </Button>
      </p>
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">Loading your Friends…</output>
        <ul aria-hidden="true" className="divide-y rounded-xl border">
          {SKELETON_ROWS.map((row) => (
            <li className="flex h-16 items-center gap-3 px-3" key={row}>
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-4 w-1/2" />
            </li>
          ))}
        </ul>
      </>
    ),
    Success: ({ data, refreshError }) => (
      <div className="flex flex-col gap-4">
        {Option.isSome(refreshError) && (
          <p className="text-destructive text-sm" role="alert">
            Could not refresh your Friends.
          </p>
        )}
        <Friends friends={data} />
      </div>
    ),
  });
};
