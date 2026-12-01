import type { ReactNode } from "react";

/**
 * The heading of a page of the app: its title, a line under it, and actions on
 * its right, level with the title's first line however long it wraps.
 */
export const PageHeader = ({
  action,
  description,
  title,
}: {
  readonly action?: ReactNode;
  readonly description?: ReactNode;
  readonly title: string;
}) => (
  <header className="flex items-start justify-between gap-4">
    <div className="flex min-w-0 flex-col gap-1">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance break-words">
        {title}
      </h1>
      {description === undefined ? null : (
        <p className="text-muted-foreground text-sm text-pretty">
          {description}
        </p>
      )}
    </div>
    {action === undefined ? null : (
      // As tall as the title's first line, so an action of any height up to it centres on that line.
      <div className="flex h-9 shrink-0 items-center gap-2">{action}</div>
    )}
  </header>
);
