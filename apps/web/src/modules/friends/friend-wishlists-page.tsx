import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { usePageTitle } from "#/modules/app/use-page-title.ts";
import { friendWishlistsQuery } from "#/modules/friends/friend-wishes.ts";
import { FriendWishlists } from "#/modules/friends/friend-wishlists.tsx";

const route = getRouteApi("/_authenticated/friends/$handle/");

/** A Friend's Wishlists, its tab titled with the Friend's name once it is read. */
export const FriendWishlistsPage = () => {
  const { handle } = route.useParams();

  // The same query as the list's: read once.
  const friendWishlists = useQuery(friendWishlistsQuery(handle));

  usePageTitle(friendWishlists.data?.owner.displayName, m.friends_title());

  return (
    <div className="flex flex-1 flex-col">
      <FriendWishlists handle={handle} />
    </div>
  );
};
