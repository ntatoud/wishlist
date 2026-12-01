import { useQuery } from "@tanstack/react-query";
import { ArchiveIcon } from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { m } from "@wishlist/i18n/messages";
import { matchListQuery } from "@wishlist/ui-state";
import { Button } from "@wishlist/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { HistoryItem } from "#/modules/wishlists/history-item.tsx";

const HistoryLoadFailed = ({
  onRetry,
  retrying,
}: {
  readonly onRetry: () => Promise<void>;
  readonly retrying: boolean;
}) => (
  <p className="text-destructive flex items-center gap-2 text-sm" role="alert">
    <span>{m.wishes_history_load_failed()}</span>
    <Button disabled={retrying} onClick={onRetry} size="sm" variant="link">
      {m.common_try_again()}
    </Button>
  </p>
);

// The skeletons are hidden from a screen reader, which hears the status instead.
const HistoryPending = () => (
  <>
    <output className="sr-only">{m.wishes_history_loading()}</output>
    <div aria-hidden="true" className="flex flex-col gap-2">
      <Skeleton className="h-16 rounded-2xl" />
      <Skeleton className="h-16 rounded-2xl" />
    </div>
  </>
);

const NoHistory = () => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <ArchiveIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.wishes_history_empty_title()}</EmptyTitle>
      <EmptyDescription>
        {m.wishes_history_empty_description()}
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
);

/**
 * The History of the Wishlist: its archived Wishes, most recently archived
 * first, each with its reason and Restore; with none, what History is for.
 */
export const HistoryList = ({ wishlist }: { readonly wishlist: Wishlist }) => {
  const history = useQuery(
    api.wishlists.history.queryOptions({
      input: { params: { id: wishlist.id } },
    })
  );

  const retry = async () => {
    await history.refetch();
  };

  return matchListQuery(history, {
    Error: () => (
      <HistoryLoadFailed onRetry={retry} retrying={history.isFetching} />
    ),
    Empty: ({ refreshError }) => (
      <>
        <RefreshFailedAlert
          error={refreshError}
          message={m.wishes_history_refresh_failed()}
        />
        <NoHistory />
      </>
    ),
    Pending: () => <HistoryPending />,
    Success: ({ data, refreshError }) => (
      <>
        <RefreshFailedAlert
          error={refreshError}
          message={m.wishes_history_refresh_failed()}
        />
        <ul className="flex flex-col gap-2">
          {data.map((wish) => (
            <HistoryItem key={wish.id} wish={wish} wishlist={wishlist} />
          ))}
        </ul>
      </>
    ),
  });
};
