import { useQuery } from "@tanstack/react-query";
import { CircleDashedIcon } from "lucide-react";

import type { Circle } from "@wishlist/contracts/circles/circle";
import { m } from "@wishlist/i18n/messages";
import { matchListQuery } from "@wishlist/ui-state";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";
import { CircleMenu } from "#/modules/circles/circle-menu.tsx";
import { NewCircleButton } from "#/modules/circles/new-circle-button.tsx";

const SKELETON_ROWS = [0, 1] as const;

const friendCount = (count: number): string => {
  if (count === 0) {
    return m.circles_friend_count_none();
  }

  if (count === 1) {
    return m.circles_friend_count_one();
  }

  return m.circles_friend_count_many({ count });
};

const NoCircles = () => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <CircleDashedIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.circles_empty_title()}</EmptyTitle>
      <EmptyDescription>{m.circles_empty_description()}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <NewCircleButton variant="default" />
    </EmptyContent>
  </Empty>
);

const Circles = ({ circles }: { readonly circles: readonly Circle[] }) => (
  <ul
    aria-label={m.circles_title()}
    className="bg-card divide-y overflow-hidden rounded-2xl border"
  >
    {circles.map((circle) => (
      <li className="flex items-center gap-3 py-2.5 pr-2 pl-4" key={circle.id}>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-medium">{circle.name}</span>
          <span className="text-muted-foreground text-xs">
            {friendCount(circle.friendCount)}
          </span>
        </span>
        <CircleMenu circle={circle} />
      </li>
    ))}
  </ul>
);

/** The User's Circles, each with how many Friends it holds and its menu. */
export const CirclesList = () => {
  const circles = useQuery(api.circles.list.queryOptions());

  const retry = async () => {
    await circles.refetch();
  };

  return matchListQuery(circles, {
    Empty: ({ refreshError }) => (
      <div className="flex flex-col gap-4">
        <RefreshFailedAlert
          error={refreshError}
          message={m.circles_refresh_failed()}
        />
        <NoCircles />
      </div>
    ),
    Error: () => (
      <RetryAlert
        isRetrying={circles.isFetching}
        message={m.circles_load_failed()}
        onRetry={retry}
      />
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.circles_loading()}</output>
        <div aria-hidden="true" className="flex flex-col gap-px">
          {SKELETON_ROWS.map((row) => (
            <Skeleton className="h-14 rounded-2xl" key={row} />
          ))}
        </div>
      </>
    ),
    Success: ({ data, refreshError }) => (
      <div className="flex flex-col gap-4">
        <RefreshFailedAlert
          error={refreshError}
          message={m.circles_refresh_failed()}
        />
        <Circles circles={data} />
      </div>
    ),
  });
};
