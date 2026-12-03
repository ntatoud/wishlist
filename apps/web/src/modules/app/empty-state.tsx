import type { ReactNode } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

/** What a list or page shows with nothing in it: an icon, why, and what to do next. */
export const EmptyState = ({
  action,
  className,
  description,
  icon,
  title,
}: {
  readonly action?: ReactNode;
  readonly className?: string;
  readonly description: string;
  readonly icon: ReactNode;
  readonly title: string;
}) => (
  <Empty className={className}>
    <EmptyHeader>
      <EmptyMedia variant="icon">{icon}</EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      <EmptyDescription>{description}</EmptyDescription>
    </EmptyHeader>
    {action === undefined ? null : <EmptyContent>{action}</EmptyContent>}
  </Empty>
);
