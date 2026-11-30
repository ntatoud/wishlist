import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import type { User } from "@wishlist/contracts/auth/current-user";

import { AccountMenu } from "#/modules/app/account-menu.tsx";
import { ACCOUNT_TAB, PAGE_TABS } from "#/modules/app/tabs.ts";

/**
 * The pages of a signed-in User. Below `md`, tabs fixed at the bottom of the
 * screen; from `md`, a top bar. CSS alone switches them, so the server renders
 * both and the right one shows before hydration.
 */
export const AppLayout = ({
  user,
  children,
}: {
  readonly user: typeof User.Type;
  readonly children: ReactNode;
}) => (
  <div className="flex min-h-dvh flex-col">
    <header className="bg-background sticky top-0 z-10 hidden border-b md:block">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-6 px-6">
        <span className="font-heading font-semibold tracking-tight">
          Wishlist
        </span>
        <nav
          aria-label="Main"
          className="flex h-full flex-1 items-stretch gap-1"
        >
          {PAGE_TABS.map((tab) => (
            <Link
              activeOptions={{ exact: tab.exact }}
              className="text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground flex items-center gap-2 border-b-2 border-transparent px-3 text-sm"
              key={tab.to}
              to={tab.to}
            >
              <tab.icon aria-hidden className="size-4" />
              {tab.label}
            </Link>
          ))}
        </nav>
        <AccountMenu user={user} />
      </div>
    </header>
    <main className="pb-tab-bar mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-5 md:px-6 md:pt-8 md:pb-8">
      {children}
    </main>
    <nav
      aria-label="Tabs"
      className="bg-background pb-safe fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t md:hidden"
    >
      {[...PAGE_TABS, ACCOUNT_TAB].map((tab) => (
        <Link
          activeOptions={{ exact: tab.exact }}
          className="text-muted-foreground aria-[current=page]:text-primary h-tab-bar flex flex-col items-center justify-center gap-1 text-xs"
          key={tab.to}
          to={tab.to}
        >
          <tab.icon aria-hidden className="size-5" />
          {tab.label}
        </Link>
      ))}
    </nav>
  </div>
);
