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

/** A page that leads nowhere: what happened, and a link home, centred in the height it is given. */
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
  <div className="flex flex-1 flex-col justify-center">
    <Empty className={["flex-none", className].join(" ")}>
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
