/** The heading of a page of the app. */
export const PageHeader = ({ title }: { readonly title: string }) => (
  <h1 className="font-heading text-3xl font-semibold tracking-tight">
    {title}
  </h1>
);
