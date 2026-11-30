import { useQuery } from "@tanstack/react-query";
import { Option } from "effect";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { matchQuery } from "@wishlist/ui-state";
import { Button } from "@wishlist/ui/button";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { PageHeader } from "#/modules/app/page-header.tsx";
import { CreateWishlistCard } from "#/modules/wishlists/create-wishlist-card.tsx";
import { WishlistMenu } from "#/modules/wishlists/wishlist-menu.tsx";

const Owned = ({ wishlist }: { readonly wishlist: Wishlist }) => (
  <header className="flex items-start justify-between gap-4">
    <div className="flex min-w-0 flex-col gap-1">
      <PageHeader title={wishlist.name} />
      <p className="text-muted-foreground text-sm">
        Prices in {wishlist.currency}
      </p>
    </div>
    <WishlistMenu wishlist={wishlist} />
  </header>
);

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
          <Owned wishlist={data} />
        )}
      </div>
    ),
  });
};
