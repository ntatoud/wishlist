import { useQuery } from "@tanstack/react-query";
import { Array as Arr, DateTime, Option } from "effect";
import { ListIcon } from "lucide-react";

import type { Placeholder } from "@wishlist/contracts/placeholders/placeholder";
import { formatDateTime } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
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

const SKELETON_ROWS = [0, 1, 2] as const;

const Items = ({ placeholders }: { placeholders: readonly Placeholder[] }) => {
  if (Arr.isReadonlyArrayEmpty(placeholders)) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ListIcon />
          </EmptyMedia>
          <EmptyTitle>{m.placeholders_empty_title()}</EmptyTitle>
          <EmptyDescription>
            {m.placeholders_empty_description()}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ul className="divide-y rounded-xl border">
      {placeholders.map((placeholder) => (
        <li
          className="flex items-center justify-between gap-4 px-4 py-3"
          key={placeholder.id}
        >
          <span className="truncate">{placeholder.label}</span>
          <time
            className="text-muted-foreground shrink-0 text-sm"
            dateTime={DateTime.formatIso(placeholder.createdAt)}
          >
            {formatDateTime(DateTime.toDate(placeholder.createdAt))}
          </time>
        </li>
      ))}
    </ul>
  );
};

export const List = () => {
  const placeholders = useQuery(api.placeholders.list.queryOptions());

  const retry = async () => {
    await placeholders.refetch();
  };

  return matchQuery(placeholders, {
    Error: () => (
      <p
        className="text-destructive flex items-center gap-2 text-sm"
        role="alert"
      >
        <span>{m.placeholders_load_failed()}</span>
        <Button
          disabled={placeholders.isFetching}
          onClick={retry}
          size="sm"
          variant="link"
        >
          {m.common_try_again()}
        </Button>
      </p>
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.placeholders_loading()}</output>
        <ul aria-hidden="true" className="divide-y rounded-xl border">
          {SKELETON_ROWS.map((row) => (
            <li className="flex h-12 items-center px-4" key={row}>
              <Skeleton className="h-4 w-1/2" />
            </li>
          ))}
        </ul>
      </>
    ),
    Success: ({ data, refreshError }) => (
      <div className="flex flex-col gap-4">
        {Option.isSome(refreshError) && (
          <p className="text-destructive text-sm" role="alert">
            {m.placeholders_refresh_failed()}
          </p>
        )}
        <Items placeholders={data} />
      </div>
    ),
  });
};
