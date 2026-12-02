import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { usePageTitle } from "#/modules/app/use-page-title.ts";
import { WishlistById } from "#/modules/wishlists/wishlist-by-id.tsx";

const route = getRouteApi("/_authenticated/wishlists/$id");

/** One Wishlist of the User's, its tab titled with its name once it is read. */
export const WishlistPage = () => {
  const { id } = route.useParams();

  // The same query as the Wishlist's: read once.
  const wishlists = useQuery(api.wishlists.list.queryOptions());
  const name = wishlists.data?.find((each) => each.id === id)?.name;

  usePageTitle(name, m.wishlists_page_title());

  return (
    <div className="flex flex-1 flex-col">
      <WishlistById id={id} />
    </div>
  );
};
