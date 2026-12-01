import { useId } from "react";
import type { ReactNode } from "react";

import { SettingsCard } from "@wishlist/ui/settings-card";

/** A titled group of the Account page: its rows (`AccountSetting`) in one card. */
export const AccountSection = ({
  children,
  title,
}: {
  readonly children: ReactNode;
  readonly title: string;
}) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 className="font-heading px-1 text-lg font-semibold" id={headingId}>
        {title}
      </h2>
      <SettingsCard>{children}</SettingsCard>
    </section>
  );
};
