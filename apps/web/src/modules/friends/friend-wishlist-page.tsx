import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { usePageTitle } from "#/modules/app/use-page-title.ts";
import {
  friendWishlistHeading,
  friendWishlistQuery,
} from "#/modules/friends/friend-wishes.ts";
import { FriendWishlist } from "#/modules/friends/friend-wishlist.tsx";

const route = getRouteApi("/_authenticated/friends/$handle/$wishlistId");

/** A Friend's Wishlist, its tab titled with the Wishlist's name once it is read. */
export const FriendWishlistPage = () => {
  const { handle, wishlistId } = route.useParams();

  // The same query as the Wishlist's: read once.
  const friendWishlist = useQuery(friendWishlistQuery(handle, wishlistId));

  usePageTitle(
    friendWishlist.data === undefined
      ? undefined
      : friendWishlistHeading(friendWishlist.data).title,
    m.friends_title()
  );

  return (
    <div className="flex flex-1 flex-col">
      <FriendWishlist handle={handle} wishlistId={wishlistId} />
    </div>
  );
};
