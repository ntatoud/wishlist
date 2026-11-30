// PROTOTYPE: the decided chrome. Bottom tabs below `md`, a top bar from `md`.
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@wishlist/ui/menu";
import { BookmarkCheckIcon, GiftIcon, UserIcon, UsersIcon } from "lucide-react";
import type { ReactNode } from "react";

import { PrototypeStore } from "./store.tsx";

const tabs = [
  { icon: GiftIcon, label: "My Wishlist", match: (p: string) => p === "/", to: "/" },
  { icon: UsersIcon, label: "Friends", match: (p: string) => p.startsWith("/friends"), to: "/friends" },
  { icon: BookmarkCheckIcon, label: "Reserved", match: (p: string) => p === "/reserved", to: "/reserved" },
] as const;
const account = { icon: UserIcon, label: "Account", match: (p: string) => p === "/account", to: "/account" } as const;

export const AppChrome = ({ name, children }: { name: string; children: ReactNode }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <PrototypeStore>
      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-10 hidden border-b bg-background md:block">
          <div className="mx-auto flex h-14 max-w-3xl items-center gap-6 px-6">
            <span className="font-heading font-semibold tracking-tight">Wishlist</span>
            <nav className="flex h-full flex-1 items-stretch gap-1">
              {tabs.map((tab) => (
                <Link
                  className={[
                    "flex items-center gap-2 border-b-2 px-3 text-sm",
                    tab.match(pathname) ? "border-primary text-foreground" : "border-transparent text-muted-foreground",
                  ].join(" ")}
                  key={tab.to}
                  search={true}
                  to={tab.to}
                >
                  <tab.icon className="size-4" />
                  {tab.label}
                </Link>
              ))}
            </nav>
            <Menu>
              <MenuTrigger render={<button aria-label="Account menu" className="rounded-full" type="button" />}>
                <Avatar><AvatarFallback>{name.slice(0, 1)}</AvatarFallback></Avatar>
              </MenuTrigger>
              <MenuContent>
                <MenuItem onClick={() => void navigate({ to: "/account" })}>Account</MenuItem>
                <MenuSeparator />
                <MenuItem onClick={() => void navigate({ to: "/account" })}>Sign out</MenuItem>
              </MenuContent>
            </Menu>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28 md:px-6 md:pt-8">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
          <div className="grid grid-cols-4">
            {[...tabs, account].map((tab) => (
              <Link
                className={["flex flex-col items-center gap-1 py-2.5 text-[11px]", tab.match(pathname) ? "text-primary" : "text-muted-foreground"].join(" ")}
                key={tab.to}
                search={true}
                to={tab.to}
              >
                <tab.icon className="size-5" />
                {tab.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </PrototypeStore>
  );
};
