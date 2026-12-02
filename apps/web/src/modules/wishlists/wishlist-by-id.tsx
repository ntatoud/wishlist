import { useQuery } from "@tanstack/react-query";
import { SearchXIcon } from "lucide-react";

import type { ListedWishlist } from "@wishlist/contracts/wishlists/listed-wishlist";
import { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { DeadEnd } from "#/modules/app/dead-end.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { OwnedWishlist } from "#/modules/wishlists/owned-wishlist.tsx";

/** The Wishlist of `id` among `wishlists`, as the Owner's page reads it. */
const findWishlist = (
  wishlists: readonly ListedWishlist[],
  id: string
): Wishlist | null => {
  const found = wishlists.find((each) => each.id === id);

  return found === undefined
    ? null
    : new Wishlist({
        createdAt: found.createdAt,
        currency: found.currency,
        eventDate: found.eventDate,
        id: found.id,
        name: found.name,
      });
};

/**
 * One Wishlist of the User's, found by `id` among their live ones. An id none
 * of them has, a malformed one included, shows a not-found page.
 */
export const WishlistById = ({ id }: { readonly id: string }) => {
  const wishlist = useQuery({
    ...api.wishlists.list.queryOptions(),
    select: (wishlists) => findWishlist(wishlists, id),
  });

  const retry = async () => {
    await wishlist.refetch();
  };

  return matchQuery(wishlist, {
    Error: () => (
      <RetryAlert
        isRetrying={wishlist.isFetching}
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
    Success: ({ data, refreshError }) =>
      data === null ? (
        <DeadEnd
          back={m.wishlists_not_found_back()}
          description={m.wishlists_not_found_description()}
          icon={<SearchXIcon aria-hidden />}
          title={m.wishlists_not_found_title()}
        />
      ) : (
        <div className="flex flex-col gap-6">
          <RefreshFailedAlert
            error={refreshError}
            message={m.wishlists_refresh_failed()}
          />
          <OwnedWishlist wishlist={data} />
        </div>
      ),
  });
};
