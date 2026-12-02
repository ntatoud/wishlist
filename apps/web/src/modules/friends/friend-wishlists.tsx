import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Schema } from "effect";
import type { Option } from "effect";
import { ChevronRightIcon, GiftIcon } from "lucide-react";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import type { FriendWishlistList } from "@wishlist/contracts/wishlists/friend-wishlist";
import { formatDay } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { Badge } from "@wishlist/ui/badge";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";
import { Skeleton } from "@wishlist/ui/skeleton";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { FriendMenu } from "#/modules/friends/friend-menu.tsx";
import { friendWishlistsQuery } from "#/modules/friends/friend-wishes.ts";
import { NotAFriend } from "#/modules/friends/not-a-friend.tsx";

const isFriendNotFound = Schema.is(FriendNotFound);

const SKELETON_ROWS = [0, 1, 2] as const;

type Data = typeof FriendWishlistList.Type;

// Whether hidden ones exist stays unsaid: an Audience must not leak.
const NoWishlists = ({ name }: { readonly name: string }) => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <GiftIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.friends_wishlists_empty_title()}</EmptyTitle>
      <EmptyDescription>
        {m.friends_wishlists_empty_description({ name })}
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
);

const Wishlists = ({ owner, wishlists }: Data) => (
  <ul
    aria-label={m.friends_wishlists_label({ name: owner.displayName })}
    className="bg-card divide-y overflow-hidden rounded-2xl border"
  >
    {wishlists.map(({ eventDate, id, isPast, name }) => (
      <li
        className="has-[a:hover]:bg-muted/60 has-[a:active]:bg-muted transition-colors"
        key={id}
      >
        <Link
          className="group focus-visible:ring-ring/50 flex min-w-0 items-center gap-3 px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-inset"
          params={{ handle: owner.handle, wishlistId: id }}
          to="/friends/$handle/$wishlistId"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm font-medium">{name}</span>
            {eventDate === null ? null : (
              <span className="text-muted-foreground flex items-center gap-2 text-xs">
                <time dateTime={eventDate}>{formatDay(eventDate)}</time>
                {isPast ? (
                  <Badge variant="secondary">
                    {m.friends_wishlists_past()}
                  </Badge>
                ) : null}
              </span>
            )}
          </span>
          <ChevronRightIcon
            aria-hidden
            className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </li>
    ))}
  </ul>
);

// The skeletons are hidden from a screen reader, which hears the status instead.
const FriendWishlistsPending = () => (
  <>
    <output className="sr-only">{m.friends_wishlists_loading()}</output>
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      <ul className="bg-card divide-y overflow-hidden rounded-2xl border">
        {SKELETON_ROWS.map((row) => (
          <li
            className="flex h-16 flex-col justify-center gap-2 px-4"
            key={row}
          >
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/4" />
          </li>
        ))}
      </ul>
    </div>
  </>
);

const FriendWishlistsLoaded = ({
  data,
  onRemoved,
  refreshError,
}: {
  readonly data: Data;
  readonly onRemoved: () => Promise<void>;
  readonly refreshError: Option.Option<unknown>;
}) => {
  const { owner, wishlists } = data;

  return (
    <div className="flex flex-col gap-6">
      <RefreshFailedAlert
        error={refreshError}
        message={m.friends_wishlists_refresh_failed()}
      />
      <PageHeader
        action={<FriendMenu edge friend={owner} onRemoved={onRemoved} />}
        description={m.common_handle({ handle: owner.handle })}
        title={owner.displayName}
      />
      {wishlists.length === 0 ? (
        <NoWishlists name={owner.displayName} />
      ) : (
        <Wishlists owner={owner} wishlists={wishlists} />
      )}
    </div>
  );
};

/**
 * A Friend's Wishlists the User may see, in the server's order, each opening
 * it; a menu removes the Friend.
 */
export const FriendWishlists = ({ handle }: { readonly handle: string }) => {
  const friendWishlists = useQuery(friendWishlistsQuery(handle));
  const navigate = useNavigate();

  // Removed, the Friend's Wishlists are out of reach: back to the Friends.
  const leave = async () => {
    await navigate({ to: "/friends" });
  };

  const retry = async () => {
    await friendWishlists.refetch();
  };

  return matchQuery(friendWishlists, {
    Error: ({ error }) =>
      // The same answer for a stranger, the User and an unknown Handle.
      isFriendNotFound(error) ? (
        <NotAFriend />
      ) : (
        <RetryAlert
          isRetrying={friendWishlists.isFetching}
          message={m.friends_wishlists_load_failed()}
          onRetry={retry}
        />
      ),
    Pending: () => <FriendWishlistsPending />,
    Success: ({ data, refreshError }) => (
      <FriendWishlistsLoaded
        data={data}
        onRemoved={leave}
        refreshError={refreshError}
      />
    ),
  });
};
