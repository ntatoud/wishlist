import type { ReactNode } from "react";

/**
 * The heading of a page with no app around it, with an optional way `back` on
 * the title's left, level with its first line, as `PageHeader` places it.
 */
export const PublicPageHeader = ({
  back,
  description,
  title,
}: {
  /** A `BackButton` to the page or step before. */
  readonly back?: ReactNode;
  readonly description?: string;
  readonly title: string;
}) => (
  <header className="flex items-start gap-1">
    {back === undefined ? null : (
      <div className="flex h-9 shrink-0 items-center">{back}</div>
    )}
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      {description !== undefined && (
        <p className="text-muted-foreground text-sm text-pretty">
          {description}
        </p>
      )}
    </div>
  </header>
);
