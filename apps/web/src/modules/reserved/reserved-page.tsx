import { useQuery } from "@tanstack/react-query";
import { BookmarkCheckIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import { matchListQuery } from "@wishlist/ui-state";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { ReservedGroup } from "#/modules/reserved/reserved-group.tsx";

const NothingReserved = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <BookmarkCheckIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.reserved_empty_title()}</EmptyTitle>
      <EmptyDescription>{m.reserved_empty_description()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
);

/** My Reservations on my Friends' Wishlists, one group per Friend. */
const ReservedList = () => {
  const reserved = useQuery(api.wishlists.reserved.queryOptions());

  const retry = async () => {
    await reserved.refetch();
  };

  return matchListQuery(reserved, {
    Empty: ({ refreshError }) => (
      <>
        <RefreshFailedAlert
          error={refreshError}
          message={m.reserved_refresh_failed()}
        />
        <NothingReserved />
      </>
    ),
    Error: () => (
      <RetryAlert
        isRetrying={reserved.isFetching}
        message={m.reserved_load_failed()}
        onRetry={retry}
      />
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.reserved_loading()}</output>
        <div aria-hidden="true" className="flex flex-col gap-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </>
    ),
    Success: ({ data, refreshError }) => (
      <>
        <RefreshFailedAlert
          error={refreshError}
          message={m.reserved_refresh_failed()}
        />
        <div className="flex flex-col gap-6">
          {data.map((group) => (
            <ReservedGroup group={group} key={group.owner.id} />
          ))}
        </div>
      </>
    ),
  });
};

/** The Wishes the User reserved on their Friends' Wishlists. */
export const ReservedPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader title={m.reserved_title()} />
    <ReservedList />
  </div>
);
