import { SearchXIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import { Skeleton } from "@wishlist/ui/skeleton";

import { BackButton } from "#/modules/app/back-button.tsx";
import { DeadEnd } from "#/modules/app/dead-end.tsx";
import { QueryStates } from "#/modules/app/query-states.tsx";
import type { QueryMessages } from "#/modules/app/query-states.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { OwnedWishlist } from "#/modules/wishlists/owned-wishlist.tsx";
import { wishlistByIdQueryOptions } from "#/modules/wishlists/wishlist-by-id-query.ts";

const MESSAGES = {
  loadFailed: m.wishlists_load_failed,
  loading: m.wishlists_loading,
} satisfies QueryMessages;

/**
 * One Wishlist of the User's, found by `id` among their live ones. An id none
 * of them has, a malformed one included, shows a not-found page.
 */
export const WishlistById = ({ id }: { readonly id: string }) => (
  <QueryStates
    messages={MESSAGES}
    options={wishlistByIdQueryOptions(id)}
    skeleton={<Skeleton aria-hidden="true" className="h-9 w-1/2" />}
  >
    {(wishlist, refreshError) =>
      // The not-found page fills the height, so no alert sits above it.
      wishlist === null ? (
        <DeadEnd
          back={m.wishlists_back()}
          description={m.wishlists_not_found_description()}
          icon={<SearchXIcon aria-hidden />}
          title={m.wishlists_not_found_title()}
        />
      ) : (
        <div className="flex flex-col gap-6">
          <RefreshFailedAlert
            error={refreshError}
            message={m.wishlists_refresh_failed()}
          />
          <OwnedWishlist
            back={<BackButton label={m.wishlists_back()} to="/" />}
            wishlist={wishlist}
          />
        </div>
      )
    }
  </QueryStates>
);
