import { UsersIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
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
    <PageHeader title={m.friends_title()} />
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>{m.friends_empty_title()}</EmptyTitle>
        <EmptyDescription>{m.friends_empty_description()}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
);
