import type { Option } from "effect";
import type { ReactNode } from "react";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { RefreshFailedAlert } from "#/modules/app/refresh-failed-alert.tsx";

/**
 * A Friend's page once loaded: a failed refresh, then its header, with a way
 * back on its left and any `action` on its right, then `children`. A `mark`
 * goes before the title.
 */
export const FriendPageFrame = ({
  action,
  back,
  children,
  description,
  mark,
  refreshError,
  refreshFailed,
  title,
}: {
  readonly action?: ReactNode;
  /** A `BackButton` left of the title. */
  readonly back: ReactNode;
  readonly children: ReactNode;
  readonly description: string;
  readonly mark?: ReactNode;
  readonly refreshError: Option.Option<unknown>;
  /** What the alert says when a refresh fails. */
  readonly refreshFailed: string;
  readonly title: string;
}) => (
  <div className="flex flex-col gap-6">
    <RefreshFailedAlert error={refreshError} message={refreshFailed} />
    <PageHeader
      action={action}
      back={back}
      description={description}
      mark={mark}
      title={title}
    />
    {children}
  </div>
);
