import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Schema } from "effect";
import type { Option } from "effect";
import { GiftIcon, UserXIcon } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";
import type {
  FriendWishlist as FriendWishlistData,
  FriendWish,
} from "@wishlist/contracts/wishlists/friend-wishlist";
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

import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { FriendMenu } from "#/modules/friends/friend-menu.tsx";
import { FriendWishCard } from "#/modules/friends/friend-wish-card.tsx";
import {
  friendWishlistHeading,
  friendWishlistQuery,
  splitByReservation,
} from "#/modules/friends/friend-wishes.ts";
import { WishCardsSkeleton } from "#/modules/wishlists/wish-cards-skeleton.tsx";

const isFriendNotFound = Schema.is(FriendNotFound);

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

const Notice = ({
  description,
  icon,
  title,
}: {
  readonly description: string;
  readonly icon: ReactNode;
  readonly title: string;
}) => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">{icon}</EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      <EmptyDescription>{description}</EmptyDescription>
    </EmptyHeader>
  </Empty>
);

/** A titled section of Wishes; with none, `empty` in their place. */
const WishesSection = ({
  currency,
  empty,
  ownerName,
  title,
  wishes,
}: {
  readonly currency: string;
  readonly empty: string;
  readonly ownerName: string;
  readonly title: string;
  readonly wishes: readonly FriendWish[];
}) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 className="font-heading text-base font-semibold" id={headingId}>
        {title}
      </h2>
      {wishes.length === 0 ? (
        <p className="text-muted-foreground text-sm">{empty}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {wishes.map((wish) => (
            <FriendWishCard
              currency={currency}
              key={wish.id}
              ownerName={ownerName}
              wish={wish}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

const Wishes = ({
  currency,
  name,
  wishes,
}: {
  readonly currency: string;
  readonly name: string;
  readonly wishes: readonly FriendWish[];
}) => {
  if (wishes.length === 0) {
    return (
      <Notice
        description={m.friends_wishlist_no_wishes_description({ name })}
        icon={<GiftIcon aria-hidden />}
        title={m.friends_wishlist_no_wishes_title()}
      />
    );
  }

  const { available, reserved } = splitByReservation(wishes);

  return (
    <div className="flex flex-col gap-8">
      <WishesSection
        currency={currency}
        empty={m.friends_wishlist_available_none()}
        ownerName={name}
        title={m.friends_wishlist_available()}
        wishes={available}
      />
      <WishesSection
        currency={currency}
        empty={m.friends_wishlist_reserved_none()}
        ownerName={name}
        title={m.friends_wishlist_reserved()}
        wishes={reserved}
      />
    </div>
  );
};

// The skeletons are hidden from a screen reader, which hears the status instead.
const FriendWishlistPending = () => (
  <>
    <output className="sr-only">{m.friends_wishlist_loading()}</output>
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-40 rounded-full" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-32 rounded-full" />
        <WishCardsSkeleton withAction />
      </div>
    </div>
  </>
);

const FriendWishlistLoaded = ({
  data,
  onRemoved,
  refreshError,
}: {
  readonly data: typeof FriendWishlistData.Type;
  readonly onRemoved: () => Promise<void>;
  readonly refreshError: Option.Option<unknown>;
}) => {
  const { owner, wishlist } = data;
  const name = owner.displayName;
  const { subtitle, title } = friendWishlistHeading(data);

  return (
    <div className="flex flex-col gap-6">
      <RefreshFailedAlert
        error={refreshError}
        message={m.friends_wishlist_refresh_failed()}
      />
      <PageHeader
        action={<FriendMenu edge friend={owner} onRemoved={onRemoved} />}
        description={subtitle}
        title={title}
      />
      {wishlist === null ? (
        <Notice
          description={m.friends_wishlist_none_description({ name })}
          icon={<GiftIcon aria-hidden />}
          title={m.friends_wishlist_none_title()}
        />
      ) : (
        <Wishes
          currency={wishlist.currency}
          name={name}
          wishes={wishlist.wishes}
        />
      )}
    </div>
  );
};

/**
 * A Friend's Wishlist, read only: its Owner and name, with a menu to remove
 * them, then its Wishes, still available and already reserved.
 */
export const FriendWishlist = ({ handle }: { readonly handle: string }) => {
  const friendWishlist = useQuery(friendWishlistQuery(handle));
  const navigate = useNavigate();

  // Removed, the Friend's Wishlist is out of reach: back to the Friends.
  const leave = async () => {
    await navigate({ to: "/friends" });
  };

  const retry = async () => {
    await friendWishlist.refetch();
  };

  return matchQuery(friendWishlist, {
    Error: ({ error }) =>
      // The same answer for a stranger, the Owner and an unknown id.
      isFriendNotFound(error) ? (
        <NotAFriend />
      ) : (
        <RetryAlert
          isRetrying={friendWishlist.isFetching}
          message={m.friends_wishlist_load_failed()}
          onRetry={retry}
        />
      ),
    Pending: () => <FriendWishlistPending />,
    Success: ({ data, refreshError }) => (
      <FriendWishlistLoaded
        data={data}
        onRemoved={leave}
        refreshError={refreshError}
      />
    ),
  });
};
