import { BookmarkCheckIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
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
    <PageHeader title={m.reserved_title()} />
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <BookmarkCheckIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>{m.reserved_empty_title()}</EmptyTitle>
        <EmptyDescription>{m.reserved_empty_description()}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
);
