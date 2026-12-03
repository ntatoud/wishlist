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

import { api } from "#/lib/api.ts";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { WishCard } from "#/modules/wishlists/wish-card.tsx";
import type { WishActions } from "#/modules/wishlists/wish-card.tsx";
import { WishCardsSkeleton } from "#/modules/wishlists/wish-cards-skeleton.tsx";

// The skeletons are hidden from a screen reader, which hears the status instead.
const WishesPending = () => (
  <>
    <output className="sr-only">{m.wishes_loading()}</output>
    <WishCardsSkeleton />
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
 * The Wishes of the Wishlist as cards, newest first, each with a menu of
 * `actions`; with none, an invitation to add the first one, which calls
 * `onAdd`.
 */
export const WishesList = ({
  actions,
  wishlist,
  onAdd,
}: {
  readonly actions: WishActions;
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
    Empty: ({ refreshError }) => (
      <>
        <RefreshFailedAlert
          error={refreshError}
          message={m.wishes_refresh_failed()}
        />
        <NoWishes onAdd={onAdd} />
      </>
    ),
    Error: () => (
      <RetryAlert
        isRetrying={wishes.isFetching}
        message={m.wishes_load_failed()}
        onRetry={retry}
      />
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
            <WishCard
              actions={actions}
              currency={wishlist.currency}
              key={wish.id}
              wish={wish}
            />
          ))}
        </ul>
      </>
    ),
  });
};
