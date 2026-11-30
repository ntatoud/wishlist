import { cn } from "cn";
import type { ReactElement } from "react";

function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">): ReactElement {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "bg-muted animate-pulse rounded-2xl motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
