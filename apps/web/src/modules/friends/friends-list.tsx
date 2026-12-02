import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { DateTime } from "effect";
import { ChevronRightIcon, UsersIcon } from "lucide-react";

import type { Friend } from "@wishlist/contracts/friends/friend";
import { formatDate } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import { matchListQuery } from "@wishlist/ui-state";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { UserMark } from "#/modules/app/user-mark.tsx";
import { FriendMenu } from "#/modules/friends/friend-menu.tsx";
import { InviteShare } from "#/modules/friends/invite-share.tsx";

const SKELETON_ROWS = [0, 1, 2] as const;

const NoFriends = () => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <UsersIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.friends_empty_title()}</EmptyTitle>
      <EmptyDescription>{m.friends_empty_description()}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <InviteShare variant="default" />
    </EmptyContent>
  </Empty>
);

const Friends = ({ friends }: { readonly friends: readonly Friend[] }) => (
  <ul className="bg-card divide-y overflow-hidden rounded-2xl border">
    {friends.map((friend) => (
      <li
        className="has-[a:hover]:bg-muted/60 has-[a:active]:bg-muted flex items-center gap-1 pr-2 transition-colors"
        key={friend.id}
      >
        <Link
          className="group focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-inset"
          params={{ handle: friend.handle }}
          to="/friends/$handle"
        >
          <UserMark
            displayName={friend.displayName}
            pictureHash={null}
            userId={friend.id}
          />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate text-sm font-medium">
                {friend.displayName}
              </span>
              <span className="text-muted-foreground truncate text-sm">
                {m.common_handle({ handle: friend.handle })}
              </span>
            </span>
            <time
              className="text-muted-foreground text-xs"
              dateTime={DateTime.formatIso(friend.friendsSince)}
            >
              {m.friends_since({
                date: formatDate(DateTime.toDate(friend.friendsSince)),
              })}
            </time>
          </span>
          <ChevronRightIcon
            aria-hidden
            className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
        <FriendMenu friend={friend} />
      </li>
    ))}
  </ul>
);

/** The User's Friends; tapping one opens their Wishlist, its menu removes them. */
export const FriendsList = () => {
  const friends = useQuery(api.friends.list.queryOptions());

  const retry = async () => {
    await friends.refetch();
  };

  return matchListQuery(friends, {
    Empty: ({ refreshError }) => (
      <div className="flex flex-col gap-4">
        <RefreshFailedAlert
          error={refreshError}
          message={m.friends_refresh_failed()}
        />
        <NoFriends />
      </div>
    ),
    Error: () => (
      <RetryAlert
        isRetrying={friends.isFetching}
        message={m.friends_load_failed()}
        onRetry={retry}
      />
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.friends_loading()}</output>
        <ul
          aria-hidden="true"
          className="bg-card divide-y overflow-hidden rounded-2xl border"
        >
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
        <RefreshFailedAlert
          error={refreshError}
          message={m.friends_refresh_failed()}
        />
        <Friends friends={data} />
      </div>
    ),
  });
};
