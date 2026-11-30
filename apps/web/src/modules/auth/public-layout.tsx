import type { ReactNode } from "react";

/** A narrow column, centred, for the forms of the `_public` pages. */
export const PublicLayout = ({
  children,
}: {
  readonly children: ReactNode;
}) => (
  <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-8">
    {children}
  </main>
);
