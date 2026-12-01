export const PublicPageHeader = ({
  description,
  title,
}: {
  readonly description?: string;
  readonly title: string;
}) => (
  <header className="flex flex-col gap-2">
    <h1 className="font-heading text-3xl font-semibold tracking-tight">
      {title}
    </h1>
    {description !== undefined && (
      <p className="text-muted-foreground">{description}</p>
    )}
  </header>
);
