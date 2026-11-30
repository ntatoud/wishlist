// PROTOTYPE variant B: one top bar, tabs in the middle, avatar menu on the right.
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@wishlist/ui/menu";
import type { ReactNode } from "react";

import { accountNav, mainNav } from "./nav.ts";
import { usePrototypeSignOut } from "./use-prototype-sign-out.ts";

export const VariantB = ({ name, children }: { name: string; children: ReactNode }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const signOut = usePrototypeSignOut();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-6 px-6">
          <span className="font-heading font-semibold tracking-tight">Wishlist</span>
          <nav className="flex h-full flex-1 items-stretch gap-1">
            {mainNav.map((item) => (
              <Link
                className={[
                  "flex items-center gap-2 border-b-2 px-3 text-sm",
                  pathname === item.to ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                ].join(" ")}
                key={item.to}
                search
                to={item.to}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <Menu>
            <MenuTrigger render={<button aria-label="Account menu" className="rounded-full" type="button" />}>
              <Avatar><AvatarFallback>{name.slice(0, 1)}</AvatarFallback></Avatar>
            </MenuTrigger>
            <MenuContent>
              <MenuItem onClick={() => void navigate({ search: true, to: accountNav.to })}>{accountNav.label}</MenuItem>
              <MenuSeparator />
              <MenuItem onClick={signOut}>Sign out</MenuItem>
            </MenuContent>
          </Menu>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl px-6 py-8">{children}</main>
    </div>
  );
};
