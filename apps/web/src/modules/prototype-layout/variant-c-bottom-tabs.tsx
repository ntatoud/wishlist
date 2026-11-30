// PROTOTYPE variant C: phone-first, one narrow column and a bottom tab bar on every screen size.
import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { accountNav, mainNav } from "./nav.ts";

const tabs = [...mainNav, accountNav];

export const VariantC = ({ children }: { name: string; children: ReactNode }) => {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-dvh flex-col bg-muted/40">
      <main className="mx-auto w-full max-w-md flex-1 bg-background px-5 pt-6 pb-28">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t bg-background">
        <div className="mx-auto grid max-w-md grid-cols-3">
          {tabs.map((item) => (
            <Link
              className={[
                "flex flex-col items-center gap-1 py-3 text-xs",
                pathname === item.to ? "text-primary" : "text-muted-foreground",
              ].join(" ")}
              key={item.to}
              search
              to={item.to}
            >
              <item.icon className="size-5" />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
};
