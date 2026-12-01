export const PublicPageHeader = ({
  description,
  title,
}: {
  readonly description?: string;
  readonly title: string;
}) => (
  <header className="flex flex-col gap-1">
    <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
      {title}
    </h1>
    {description !== undefined && (
      <p className="text-muted-foreground text-sm text-pretty">{description}</p>
    )}
  </header>
);
