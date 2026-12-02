import type { ReactNode } from "react";

import { Skeleton } from "@wishlist/ui/skeleton";

/**
 * A Friend's page while it loads: `label` for a screen reader, and for the
 * eye the skeleton of its header, then `children`.
 */
export const FriendPagePending = ({
  children,
  label,
}: {
  readonly children: ReactNode;
  readonly label: string;
}) => (
  // The skeletons are hidden from a screen reader, which hears the status instead.
  <>
    <output className="sr-only">{label}</output>
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-40 rounded-full" />
      </div>
      {children}
    </div>
  </>
);
