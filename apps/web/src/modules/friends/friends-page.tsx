import { UsersIcon } from "lucide-react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

import { PageHeader } from "#/modules/app/page-header.tsx";

/** The User's Friends, none yet. */
export const FriendsPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader title="Friends" />
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No Friends yet</EmptyTitle>
        <EmptyDescription>
          The people who share their Wishlist with you will show here.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
);
