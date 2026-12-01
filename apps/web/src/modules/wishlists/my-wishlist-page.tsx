import { useQuery } from "@tanstack/react-query";

import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { CreateWishlistCard } from "#/modules/wishlists/create-wishlist-card.tsx";
import { OwnedWishlist } from "#/modules/wishlists/owned-wishlist.tsx";

/** My Wishlist: the User's Wishlist and its Wishes, or the card to create it. */
export const MyWishlistPage = () => {
  const mine = useQuery(api.wishlists.mine.queryOptions());

  const retry = async () => {
    await mine.refetch();
  };

  return matchQuery(mine, {
    Error: () => (
      <RetryAlert
        isRetrying={mine.isFetching}
        message={m.wishlists_load_failed()}
        onRetry={retry}
      />
    ),
    // The skeleton is hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.wishlists_loading()}</output>
        <Skeleton aria-hidden="true" className="h-9 w-1/2" />
      </>
    ),
    Success: ({ data, refreshError }) => (
      <div className="flex flex-col gap-6">
        <RefreshFailedAlert
          error={refreshError}
          message={m.wishlists_refresh_failed()}
        />
        {data === null ? (
          <>
            <PageHeader title={m.wishlists_page_title()} />
            <CreateWishlistCard />
          </>
        ) : (
          <OwnedWishlist wishlist={data} />
        )}
      </div>
    ),
  });
};
