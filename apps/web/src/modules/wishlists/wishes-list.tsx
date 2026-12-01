import { useQuery } from "@tanstack/react-query";
import { GiftIcon, PlusIcon } from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { matchListQuery } from "@wishlist/ui-state";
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
import { WishCard } from "#/modules/wishlists/wish-card.tsx";

const WishesLoadFailed = ({
  onRetry,
  retrying,
}: {
  readonly onRetry: () => Promise<void>;
  readonly retrying: boolean;
}) => (
  <p className="text-destructive flex items-center gap-2 text-sm" role="alert">
    <span>{m.wishes_load_failed()}</span>
    <Button disabled={retrying} onClick={onRetry} size="sm" variant="link">
      {m.common_try_again()}
    </Button>
  </p>
);

// The skeletons are hidden from a screen reader, which hears the status instead.
const WishesPending = () => (
  <>
    <output className="sr-only">{m.wishes_loading()}</output>
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Skeleton className="h-32 rounded-3xl" />
      <Skeleton className="h-32 rounded-3xl" />
    </div>
  </>
);

const NoWishes = ({ onAdd }: { readonly onAdd: () => Promise<void> }) => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <GiftIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.wishes_empty_title()}</EmptyTitle>
      <EmptyDescription>{m.wishes_empty_description()}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={onAdd}>
        <PlusIcon aria-hidden />
        {m.wishes_add()}
      </Button>
    </EmptyContent>
  </Empty>
);

/**
 * The Wishes of the Wishlist as cards, newest first; with none, an invitation
 * to add the first one, which calls `onAdd`.
 */
export const WishesList = ({
  wishlist,
  onAdd,
}: {
  readonly wishlist: Wishlist;
  readonly onAdd: () => Promise<void>;
}) => {
  const wishes = useQuery(
    api.wishlists.wishes.queryOptions({
      input: { params: { id: wishlist.id } },
    })
  );

  const retry = async () => {
    await wishes.refetch();
  };

  return matchListQuery(wishes, {
    Error: () => (
      <WishesLoadFailed onRetry={retry} retrying={wishes.isFetching} />
    ),
    Empty: ({ refreshError }) => (
      <>
        <RefreshFailedAlert
          error={refreshError}
          message={m.wishes_refresh_failed()}
        />
        <NoWishes onAdd={onAdd} />
      </>
    ),
    Pending: () => <WishesPending />,
    Success: ({ data, refreshError }) => (
      <>
        <RefreshFailedAlert
          error={refreshError}
          message={m.wishes_refresh_failed()}
        />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {data.map((wish) => (
            <WishCard key={wish.id} wish={wish} wishlist={wishlist} />
          ))}
        </ul>
      </>
    ),
  });
};
