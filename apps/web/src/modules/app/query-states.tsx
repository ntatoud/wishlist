import type { QueryObserverResult } from "@tanstack/react-query";
import type { Array as Arr, Option } from "effect";
import type { ReactElement, ReactNode } from "react";

import { matchListQuery, matchQuery } from "@wishlist/ui-state";

import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";

/** What the User reads while a query loads, when it fails, and when a refresh fails. */
interface QueryMessages {
  readonly loadFailed: string;
  readonly loading: string;
  /** Without it, a failed refresh shows nothing: the data stays as it was. */
  readonly refreshFailed?: string | undefined;
}

interface StatesProps<Loaded, Failure> {
  readonly messages: QueryMessages;
  readonly query: QueryObserverResult<Loaded, Failure>;
  /** Stands in for the content while it loads; give its root `aria-hidden="true"`. */
  readonly skeleton: ReactNode;
}

/** The cases a query shares whatever it loads: Error offers a retry, Pending a skeleton. */
const loadingCases = <Loaded, Failure>({
  messages,
  query,
  skeleton,
}: StatesProps<Loaded, Failure>) => ({
  Error: () => (
    <RetryAlert
      isRetrying={query.isFetching}
      message={messages.loadFailed}
      onRetry={async () => {
        await query.refetch();
      }}
    />
  ),
  // The skeleton is hidden from a screen reader, which hears the status instead.
  Pending: () => (
    <>
      <output className="sr-only">{messages.loading}</output>
      {skeleton}
    </>
  ),
});

/** `content`, under the alert of a failed refresh when `message` names one. */
const Refreshed = ({
  children,
  error,
  message,
}: {
  readonly children: ReactElement;
  readonly error: Option.Option<unknown>;
  readonly message: string | undefined;
}) =>
  message === undefined ? (
    children
  ) : (
    <div className="flex flex-col gap-4">
      <RefreshFailedAlert error={error} message={message} />
      {children}
    </div>
  );

/** A query's states: its data once loaded, a skeleton until then, a retry when it fails. */
export const QueryStates = <Loaded, Failure>({
  children,
  ...props
}: StatesProps<Loaded, Failure> & {
  readonly children: (data: Loaded) => ReactElement;
}) =>
  matchQuery(props.query, {
    ...loadingCases(props),
    Success: ({ data, refreshError }) => (
      <Refreshed error={refreshError} message={props.messages.refreshFailed}>
        {children(data)}
      </Refreshed>
    ),
  });

/** `QueryStates` for a list: `empty` without an item, `children` given at least one. */
export const ListQueryStates = <Item, Failure>({
  children,
  empty,
  ...props
}: StatesProps<readonly Item[], Failure> & {
  readonly children: (items: Arr.NonEmptyReadonlyArray<Item>) => ReactElement;
  readonly empty: ReactElement;
}) =>
  matchListQuery(props.query, {
    ...loadingCases(props),
    Empty: ({ refreshError }) => (
      <Refreshed error={refreshError} message={props.messages.refreshFailed}>
        {empty}
      </Refreshed>
    ),
    Success: ({ data, refreshError }) => (
      <Refreshed error={refreshError} message={props.messages.refreshFailed}>
        {children(data)}
      </Refreshed>
    ),
  });
