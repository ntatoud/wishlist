import { cn } from "cn";
import { useId } from "react";
import type { ReactNode } from "react";

import { SettingsCard } from "@zenvie/ui/settings-card";

/**
 * A titled group of the Account page: its rows (`AccountSetting`) in one card.
 * `danger` draws it in the destructive color, for the rows that end the session or the account.
 */
export const AccountSection = ({
  children,
  danger = false,
  title,
}: {
  readonly children: ReactNode;
  readonly danger?: boolean;
  readonly title: string;
}) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2
        className={cn(
          "font-heading text-base font-semibold",
          danger && "text-destructive"
        )}
        id={headingId}
      >
        {title}
      </h2>
      <SettingsCard
        className={cn(danger && "ring-destructive/30 dark:ring-destructive/40")}
      >
        {children}
      </SettingsCard>
    </section>
  );
};
