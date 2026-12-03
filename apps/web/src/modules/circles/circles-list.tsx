import { CircleDashedIcon } from "lucide-react";

import type { Circle } from "@wishlist/contracts/circles/circle";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { Skeleton } from "@wishlist/ui/skeleton";

import { api } from "#/lib/api.ts";
import { EmptyState } from "#/modules/app/empty-state.tsx";
import { ListQueryStates } from "#/modules/app/query-states.tsx";
import type { QueryMessages } from "#/modules/app/query-states.tsx";
import { CircleFriendsDialog } from "#/modules/circles/circle-friends-dialog.tsx";
import { CircleMenu } from "#/modules/circles/circle-menu.tsx";
import { friendCount } from "#/modules/circles/friend-count.ts";
import { NewCircleButton } from "#/modules/circles/new-circle-button.tsx";

const MESSAGES = {
  loadFailed: m.circles_load_failed,
  loading: m.circles_loading,
  refreshFailed: m.circles_refresh_failed,
} satisfies QueryMessages;

/** A Circle: tapping it opens its Friends, its menu renames or deletes it. */
const CircleRow = ({ circle }: { readonly circle: Circle }) => {
  const friends = useResponsiveDialogController();

  return (
    <li className="flex items-center gap-1 py-1 pr-2 pl-1">
      <Button
        className="h-auto min-w-0 flex-1 flex-col items-start gap-0.5 rounded-xl px-3 py-1.5 text-left"
        onClick={async () => await friends.open()}
        variant="ghost"
      >
        <span className="w-full truncate text-sm font-medium">
          {circle.name}
        </span>
        <span className="text-muted-foreground text-xs font-normal">
          {friendCount(circle.friendCount)}
        </span>
      </Button>
      <CircleMenu circle={circle} />
      <CircleFriendsDialog circle={circle} controller={friends} />
    </li>
  );
};

const NoCircles = () => (
  <EmptyState
    action={<NewCircleButton variant="default" />}
    className="border"
    description={m.circles_empty_description()}
    icon={<CircleDashedIcon aria-hidden />}
    title={m.circles_empty_title()}
  />
);

const SKELETON_ROWS = [0, 1] as const;

const CirclesSkeleton = () => (
  <div aria-hidden="true" className="flex flex-col gap-px">
    {SKELETON_ROWS.map((row) => (
      <Skeleton className="h-14 rounded-2xl" key={row} />
    ))}
  </div>
);

/** The User's Circles, each with how many Friends it holds, to open, and its menu. */
export const CirclesList = () => (
  <ListQueryStates
    empty={<NoCircles />}
    messages={MESSAGES}
    options={api.circles.list.queryOptions()}
    skeleton={<CirclesSkeleton />}
  >
    {(circles) => (
      <ul
        aria-label={m.circles_title()}
        className="bg-card divide-y overflow-hidden rounded-2xl border"
      >
        {circles.map((circle) => (
          <CircleRow circle={circle} key={circle.id} />
        ))}
      </ul>
    )}
  </ListQueryStates>
);
