import { useQuery } from "@tanstack/react-query";
import { Option } from "effect";

import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { Button } from "@wishlist/ui/button";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { PageHeader } from "#/modules/app/page-header.tsx";
import { CreateWishlistCard } from "#/modules/wishlists/create-wishlist-card.tsx";
import { OwnedWishlistHeader } from "#/modules/wishlists/owned-wishlist-header.tsx";
import { WishesSection } from "#/modules/wishlists/wishes-section.tsx";

/** My Wishlist: the User's Wishlist and its Wishes, or the card to create it. */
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
        <span>{m.wishlists_load_failed()}</span>
        <Button
          disabled={mine.isFetching}
          onClick={retry}
          size="sm"
          variant="link"
        >
          {m.common_try_again()}
        </Button>
      </p>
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
        {Option.isSome(refreshError) && (
          <p className="text-destructive text-sm" role="alert">
            {m.wishlists_refresh_failed()}
          </p>
        )}
        {data === null ? (
          <>
            <PageHeader title={m.wishlists_page_title()} />
            <CreateWishlistCard />
          </>
        ) : (
          <>
            <OwnedWishlistHeader wishlist={data} />
            <WishesSection wishlist={data} />
          </>
        )}
      </div>
    ),
  });
};
