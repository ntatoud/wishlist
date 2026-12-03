import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, GiftIcon, PlusIcon } from "lucide-react";

import type { ListedWishlist } from "@wishlist/contracts/wishlists/listed-wishlist";
import { formatDay } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { EmptyState } from "#/modules/app/empty-state.tsx";
import { ListSkeleton } from "#/modules/app/list-skeleton.tsx";
import { ListQueryStates } from "#/modules/app/query-states.tsx";
import type { QueryMessages } from "#/modules/app/query-states.tsx";
import { AudienceLine } from "#/modules/wishlists/audience-line.tsx";
import { WishCountLine } from "#/modules/wishlists/wish-count-line.tsx";

const MESSAGES = {
  loadFailed: m.wishlists_list_load_failed,
  loading: m.wishlists_list_loading,
  refreshFailed: m.wishlists_list_refresh_failed,
} satisfies QueryMessages;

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
          <WishCountLine count={wishlist.wishCount} />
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

const NoWishlists = ({ onCreate }: { readonly onCreate: () => void }) => (
  <EmptyState
    action={
      <Button onClick={onCreate}>
        <PlusIcon aria-hidden data-icon="inline-start" />
        {m.wishlists_create()}
      </Button>
    }
    className="border"
    description={m.wishlists_empty_description()}
    icon={<GiftIcon aria-hidden />}
    title={m.wishlists_empty_title()}
  />
);

const SKELETON_ROWS = [0, 1, 2] as const;

const WishlistsSkeleton = () => (
  <ListSkeleton rowClassName="flex h-16 items-center px-4" rows={SKELETON_ROWS}>
    <Skeleton className="h-4 w-1/2" />
  </ListSkeleton>
);

/**
 * The User's live Wishlists, in the order the server gives, each with who
 * sees it; tapping one opens it. With none, the empty state offers to create one.
 */
export const WishlistsList = ({
  onCreate,
}: {
  readonly onCreate: () => void;
}) => (
  <ListQueryStates
    empty={<NoWishlists onCreate={onCreate} />}
    messages={MESSAGES}
    options={api.wishlists.list.queryOptions()}
    skeleton={<WishlistsSkeleton />}
  >
    {(wishlists) => (
      <ul className="bg-card divide-y overflow-hidden rounded-2xl border">
        {wishlists.map((wishlist) => (
          <WishlistItem key={wishlist.id} wishlist={wishlist} />
        ))}
      </ul>
    )}
  </ListQueryStates>
);
