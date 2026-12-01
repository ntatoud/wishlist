import { Skeleton } from "@wishlist/ui/skeleton";

const CARDS = [0, 1, 2] as const;

/**
 * Wish cards while they load, in the grid and the shape of the real ones (an
 * image frame, a title on two lines, a price at the bottom and, on a Friend's
 * Wishlist, the Reserve button), so nothing moves when they arrive. Hidden from
 * a screen reader: the caller announces the load.
 */
export const WishCardsSkeleton = ({
  withAction = false,
}: {
  readonly withAction?: boolean;
}) => (
  <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {CARDS.map((card) => (
      <div
        className="bg-card flex h-full flex-col overflow-hidden rounded-2xl border"
        key={card}
      >
        <Skeleton className="aspect-4/3 w-full rounded-none" />
        <div className="flex flex-1 flex-col gap-1 p-3">
          <Skeleton className="h-4 w-full rounded-full" />
          <Skeleton className="h-4 w-2/3 rounded-full" />
          <div className="mt-auto pt-2">
            <Skeleton className="h-5 w-1/3 rounded-full" />
          </div>
        </div>
        {withAction ? (
          <div className="px-3 pb-3">
            <Skeleton className="h-8 w-full rounded-full" />
          </div>
        ) : null}
      </div>
    ))}
  </div>
);
