import type { ReactNode } from "react";

/** The heading of a page of the app, with an action on its right. */
export const PageHeader = ({
  action,
  title,
}: {
  readonly action?: ReactNode;
  readonly title: string;
}) => (
  <div className="flex items-center justify-between gap-4">
    <h1 className="font-heading text-3xl font-semibold tracking-tight">
      {title}
    </h1>
    {action}
  </div>
);
