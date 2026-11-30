import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Schema } from "effect";
import { GiftIcon, UserXIcon } from "lucide-react";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { buttonVariants } from "@wishlist/ui/button";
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
import { PageHeader } from "#/modules/app/page-header.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { usePageTitle } from "#/modules/app/use-page-title.ts";

const route = getRouteApi("/_authenticated/friends/$handle");

const isFriendNotFound = Schema.is(FriendNotFound);

const MAX_RETRIES = 3;

/** No User has this Handle, or they are not the User's Friend: the same page for both. */
const NotAFriend = () => (
  <Empty className="flex-1">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <UserXIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.friends_wishlist_not_found_title()}</EmptyTitle>
      <EmptyDescription>
        {m.friends_wishlist_not_found_description()}
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Link className={buttonVariants({ variant: "outline" })} to="/friends">
        {m.friends_wishlist_not_found_back()}
      </Link>
    </EmptyContent>
  </Empty>
);

/**
 * Where a Friend's Wishlist opens, by their Handle. Only its title shows yet.
 */
export const FriendWishlistPage = () => {
  const { handle } = route.useParams();

  const friend = useQuery(
    api.friends.friend.queryOptions({
      input: { params: { handle } },
      // A 404 stays a 404: only a failed request is worth another try.
      retry: (failures, error) =>
        !isFriendNotFound(error) && failures < MAX_RETRIES,
    })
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
    Error: ({ error }) =>
      isFriendNotFound(error) ? (
        <NotAFriend />
      ) : (
        <RetryAlert
          isRetrying={friend.isFetching}
          message={m.friends_wishlist_load_failed()}
          onRetry={retry}
        />
      ),
    Pending: () => <Skeleton aria-hidden="true" className="h-9 w-56" />,
    Success: ({ data }) => (
      <div className="flex flex-1 flex-col gap-6">
        <PageHeader
          title={m.friends_wishlist_title({ name: data.displayName })}
        />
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
    ),
  });
};
