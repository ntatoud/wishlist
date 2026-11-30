import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/** The line under a `_public` form that leads to the other one: Sign-in to Sign-up, and back. */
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
