import { cn } from "cn";
import type { ReactElement } from "react";

declare module "react" {
  // A style prop carries the custom properties a class reads, as `--sidebar-width`: the components of the package
  // set them through it.
  interface CSSProperties {
    [variable: `--${string}`]: string | number | undefined;
  }
}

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
