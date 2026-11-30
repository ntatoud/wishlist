import type { ReactNode } from "react";

import { LanguageSwitcher } from "#/modules/preferences/language-switcher.tsx";

/** A narrow column, centred, for the forms of the `_public` pages, under the Language switcher. */
export const PublicLayout = ({
  children,
}: {
  readonly children: ReactNode;
}) => (
  <div className="flex min-h-dvh flex-col">
    <header className="flex justify-end p-4">
      <LanguageSwitcher />
    </header>
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-8">
      {children}
    </main>
  </div>
);
