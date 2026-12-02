import {
  CircleCheckIcon,
  InfoIcon,
  LoaderCircleIcon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { ReactElement } from "react";

/** The icon of the toast's type, read from the `data-type` of the `Toast` (the `group`) around it; a plain `toast()` shows none. */
export function ToastIcon(): ReactElement {
  const icon = "mt-px hidden size-5 shrink-0";

  return (
    <>
      <CircleCheckIcon
        className={`${icon} text-success group-data-[type=success]:block`}
        aria-hidden="true"
      />
      <InfoIcon
        className={`${icon} text-primary group-data-[type=info]:block`}
        aria-hidden="true"
      />
      <TriangleAlertIcon
        className={`${icon} text-warning group-data-[type=warning]:block`}
        aria-hidden="true"
      />
      <OctagonXIcon
        className={`${icon} text-destructive group-data-[type=error]:block`}
        aria-hidden="true"
      />
      <LoaderCircleIcon
        className={`${icon} text-muted-foreground animate-spin group-data-[type=loading]:block`}
        aria-hidden="true"
      />
    </>
  );
}
