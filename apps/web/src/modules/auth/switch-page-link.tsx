import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const SwitchPageLink = ({
  children,
  prompt,
  to,
}: {
  readonly children: ReactNode;
  readonly prompt: string;
  readonly to: "/sign-in" | "/sign-up";
}) => (
  <p className="text-muted-foreground text-sm">
    {prompt}{" "}
    <Link className="text-foreground underline underline-offset-4" to={to}>
      {children}
    </Link>
  </p>
);
