import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, GiftIcon, PlusIcon } from "lucide-react";

import type { ListedWishlist } from "@wishlist/contracts/wishlists/listed-wishlist";
import { formatDay } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import { matchListQuery } from "@wishlist/ui-state";
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";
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
import { AudienceLine } from "#/modules/wishlists/audience-line.tsx";

const SKELETON_ROWS = [0, 1, 2] as const;

const NoWishlists = ({ onCreate }: { readonly onCreate: () => void }) => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <GiftIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.wishlists_empty_title()}</EmptyTitle>
      <EmptyDescription>{m.wishlists_empty_description()}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={onCreate}>
        <PlusIcon aria-hidden data-icon="inline-start" />
        {m.wishlists_create()}
      </Button>
    </EmptyContent>
  </Empty>
);

const WishlistItem = ({ wishlist }: { readonly wishlist: ListedWishlist }) => (
  <li className="has-[a:hover]:bg-muted/60 has-[a:active]:bg-muted transition-colors">
    <Link
      className="group focus-visible:ring-ring/50 flex min-w-0 items-center gap-3 px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-inset"
      params={{ id: wishlist.id }}
      to="/wishlists/$id"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{wishlist.name}</span>
        <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {wishlist.eventDate === null ? null : (
            <span className="flex items-center gap-2">
              <time dateTime={wishlist.eventDate}>
                {formatDay(wishlist.eventDate)}
              </time>
              {wishlist.isPast ? (
                <Badge variant="secondary">{m.wishlists_past()}</Badge>
              ) : null}
            </span>
          )}
          <AudienceLine audience={wishlist.audience} />
        </span>
      </span>
      <ChevronRightIcon
        aria-hidden
        className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  </li>
);

/**
 * The User's live Wishlists, in the order the server gives, each with who
 * sees it; tapping one opens it. With none, the empty state offers to create one.
 */
export const WishlistsList = ({
  onCreate,
}: {
  readonly onCreate: () => void;
}) => {
  const wishlists = useQuery(api.wishlists.list.queryOptions());

  const retry = async () => {
    await wishlists.refetch();
  };

  return matchListQuery(wishlists, {
    Empty: ({ refreshError }) => (
      <div className="flex flex-col gap-4">
        <RefreshFailedAlert
          error={refreshError}
          message={m.wishlists_list_refresh_failed()}
        />
        <NoWishlists onCreate={onCreate} />
      </div>
    ),
    Error: () => (
      <RetryAlert
        isRetrying={wishlists.isFetching}
        message={m.wishlists_list_load_failed()}
        onRetry={retry}
      />
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.wishlists_list_loading()}</output>
        <ul
          aria-hidden="true"
          className="bg-card divide-y overflow-hidden rounded-2xl border"
        >
          {SKELETON_ROWS.map((row) => (
            <li className="flex h-16 items-center px-4" key={row}>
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
          message={m.wishlists_list_refresh_failed()}
        />
        <ul className="bg-card divide-y overflow-hidden rounded-2xl border">
          {data.map((wishlist) => (
            <WishlistItem key={wishlist.id} wishlist={wishlist} />
          ))}
        </ul>
      </div>
    ),
  });
};
