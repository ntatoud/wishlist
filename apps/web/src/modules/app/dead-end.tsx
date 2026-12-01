import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { GiftMark } from "@wishlist/brand/logo";
import { buttonVariants } from "@wishlist/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@wishlist/ui/empty";

import { WinterScenery } from "#/modules/easter-egg/christmas/winter-scenery.tsx";

/**
 * A page that leads nowhere: the gift of the logo with `icon` pinned on it,
 * what happened, and a link home, centred in the height it is given.
 */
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
    <WinterScenery />
    <Empty
      className={`motion-safe:animate-rise flex-none gap-6 ${className ?? ""}`}
    >
      <EmptyHeader className="gap-3">
        <div className="relative isolate mb-4">
          <div className="bg-logo-bow/20 absolute inset-0 -z-10 scale-150 rounded-full blur-2xl" />
          <GiftMark className="motion-safe:animate-float text-8xl" />
          <span className="bg-background text-foreground ring-border absolute -right-3 -bottom-2 flex size-10 items-center justify-center rounded-full shadow-md ring-1 *:size-5">
            {icon}
          </span>
        </div>
        <EmptyTitle className="text-2xl font-semibold">{title}</EmptyTitle>
        <EmptyDescription className="text-base">{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link className={buttonVariants()} to="/">
          {back}
        </Link>
      </EmptyContent>
    </Empty>
  </div>
);
