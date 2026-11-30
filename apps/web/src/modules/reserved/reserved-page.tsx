import { BookmarkCheckIcon } from "lucide-react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

import { PageHeader } from "#/modules/app/page-header.tsx";

/** The Wishes the User reserved on their Friends' Wishlists, none yet. */
export const ReservedPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader title="Reserved" />
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <BookmarkCheckIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>Nothing reserved yet</EmptyTitle>
        <EmptyDescription>
          The gifts you reserve for your Friends will show here.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
);
