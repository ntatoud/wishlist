import { useQuery } from "@tanstack/react-query";
import { Option } from "effect";

import { matchQuery } from "@wishlist/ui-state";
import { Button } from "@wishlist/ui/button";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { PageHeader } from "#/modules/app/page-header.tsx";
import { CreateWishlistCard } from "#/modules/wishlists/create-wishlist-card.tsx";
import { OwnedWishlistHeader } from "#/modules/wishlists/owned-wishlist-header.tsx";

/** My Wishlist: the User's Wishlist, or the card to create it. */
export const MyWishlistPage = () => {
  const mine = useQuery(api.wishlists.mine.queryOptions());

  const retry = async () => {
    await mine.refetch();
  };

  return matchQuery(mine, {
    Error: () => (
      <p
        className="text-destructive flex items-center gap-2 text-sm"
        role="alert"
      >
        <span>Could not load your Wishlist.</span>
        <Button
          disabled={mine.isFetching}
          onClick={retry}
          size="sm"
          variant="link"
        >
          Try again
        </Button>
      </p>
    ),
    // The skeleton is hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">Loading your Wishlist…</output>
        <Skeleton aria-hidden="true" className="h-9 w-1/2" />
      </>
    ),
    Success: ({ data, refreshError }) => (
      <div className="flex flex-col gap-6">
        {Option.isSome(refreshError) && (
          <p className="text-destructive text-sm" role="alert">
            Could not refresh your Wishlist.
          </p>
        )}
        {data === null ? (
          <>
            <PageHeader title="My Wishlist" />
            <CreateWishlistCard />
          </>
        ) : (
          <OwnedWishlistHeader wishlist={data} />
        )}
      </div>
    ),
  });
};
