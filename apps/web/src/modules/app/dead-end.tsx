import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

/** A page that leads nowhere: what happened, and a link home. */
export const DeadEnd = ({
  back,
  className,
  description,
  icon,
  title,
}: {
  readonly back: string;
  readonly className?: string;
  readonly description: string;
  readonly icon: ReactNode;
  readonly title: string;
}) => (
  <div className="flex flex-col">
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link className="text-sm underline underline-offset-4" to="/">
          {back}
        </Link>
      </EmptyContent>
    </Empty>
  </div>
);
