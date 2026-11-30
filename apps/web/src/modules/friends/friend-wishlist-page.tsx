import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { GiftIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { PageHeader } from "#/modules/app/page-header.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { usePageTitle } from "#/modules/app/use-page-title.ts";

const route = getRouteApi("/_authenticated/friends/$friendId");

/** "Alice's Wishlist", once the Friend is read. */
const FriendWishlistHeader = ({ friendId }: { readonly friendId: string }) => {
  const friend = useQuery(
    api.friends.friend.queryOptions({ input: { params: { friendId } } })
  );

  usePageTitle(
    friend.data === undefined
      ? undefined
      : m.friends_wishlist_title({ name: friend.data.displayName }),
    m.friends_title()
  );

  const retry = async () => {
    await friend.refetch();
  };

  return matchQuery(friend, {
    Error: () => (
      <RetryAlert
        isRetrying={friend.isFetching}
        message={m.friends_wishlist_load_failed()}
        onRetry={retry}
      />
    ),
    Pending: () => <Skeleton aria-hidden="true" className="h-9 w-56" />,
    Success: ({ data }) => (
      <PageHeader
        title={m.friends_wishlist_title({ name: data.displayName })}
      />
    ),
  });
};

/**
 * Where a Friend's Wishlist opens. Only its title shows yet.
 */
export const FriendWishlistPage = () => {
  const { friendId } = route.useParams();

  return (
    <div className="flex flex-1 flex-col gap-6">
      <FriendWishlistHeader friendId={friendId} />
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <GiftIcon aria-hidden />
          </EmptyMedia>
          <EmptyTitle>{m.friends_wishlist_empty_title()}</EmptyTitle>
          <EmptyDescription>
            {m.friends_wishlist_empty_description()}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
};
