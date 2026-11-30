import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import type { User } from "@wishlist/contracts/auth/current-user";
import type { Permission } from "@wishlist/contracts/auth/permissions";

import { AccountMenu } from "#/modules/app/account-menu.tsx";
import { ACCOUNT_TAB, PAGE_TABS } from "#/modules/app/tabs.ts";

/**
 * The pages of a signed-in User. Below `md`, tabs fixed at the bottom of the
 * screen; from `md`, a top bar. CSS alone switches them, so the server renders
 * both and the right one shows before hydration. Admin, for a User who holds
 * `adminPermission`, is in the avatar menu and on the Account page.
 */
export const AppLayout = ({
  adminPermission,
  user,
  children,
}: {
  readonly adminPermission: typeof Permission.Type | undefined;
  readonly user: typeof User.Type;
  readonly children: ReactNode;
}) => (
  <div className="flex min-h-dvh flex-col">
    <header className="bg-background pt-safe sticky top-0 z-10 hidden border-b md:block">
      <div className="px-safe-6 mx-auto flex h-14 max-w-3xl items-center gap-6">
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
        <AccountMenu adminPermission={adminPermission} user={user} />
      </div>
    </header>
    <main className="pb-tab-bar px-safe-4 pt-safe-5 md:px-safe-6 mx-auto flex w-full max-w-3xl flex-1 flex-col md:pt-8 md:pb-8">
      {children}
    </main>
    <nav
      aria-label="Tabs"
      className="bg-card shadow-tab-bar pb-safe px-safe fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 md:hidden"
    >
      {[...PAGE_TABS, ACCOUNT_TAB].map((tab) => (
        <Link
          activeOptions={{ exact: tab.exact }}
          className="group text-muted-foreground aria-[current=page]:text-foreground h-tab-bar flex flex-col items-center justify-center gap-1 text-xs aria-[current=page]:font-medium"
          key={tab.to}
          to={tab.to}
        >
          <span className="group-aria-[current=page]:bg-primary/10 flex h-7 w-12 items-center justify-center rounded-full transition-colors">
            <tab.icon aria-hidden className="size-5" />
          </span>
          {tab.label}
        </Link>
      ))}
    </nav>
  </div>
);
