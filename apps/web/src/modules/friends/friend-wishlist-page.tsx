import { GiftIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

import { PageHeader } from "#/modules/app/page-header.tsx";

/**
 * Where a Friend's Wishlist opens. It shows nothing yet: "A Friend's Wishlist"
 * (#54) builds it.
 */
export const FriendWishlistPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader title={m.friends_wishlist_title()} />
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
