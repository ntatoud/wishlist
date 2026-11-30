import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { usePageTitle } from "#/modules/app/use-page-title.ts";
import { FriendWishlist } from "#/modules/friends/friend-wishlist.tsx";

const route = getRouteApi("/_authenticated/friends/$friendId");

/** A Friend's Wishlist, its tab titled "Alice's Wishlist" once it is read. */
export const FriendWishlistPage = () => {
  const { friendId } = route.useParams();

  // The same query as the Wishlist's: read once.
  const friendWishlist = useQuery(
    api.wishlists.friendWishlist.queryOptions({
      input: { params: { friendId } },
    })
  );

  usePageTitle(
    friendWishlist.data === undefined
      ? undefined
      : m.friends_wishlist_title({
          name: friendWishlist.data.owner.displayName,
        }),
    m.friends_title()
  );

  return (
    <div className="flex flex-1 flex-col">
      <FriendWishlist friendId={friendId} />
    </div>
  );
};
