import { GiftIcon } from "lucide-react";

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
    <PageHeader title="Wishlist" />
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <GiftIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>You are Friends</EmptyTitle>
        <EmptyDescription>Their Wishlist will show here.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
);
