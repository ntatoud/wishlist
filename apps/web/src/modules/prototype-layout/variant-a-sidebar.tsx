// PROTOTYPE variant A: collapsible left sidebar, user in its footer.
import { Link, useLocation } from "@tanstack/react-router";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@wishlist/ui/sidebar";
import { LogOutIcon } from "lucide-react";
import type { ReactNode } from "react";

import { accountNav, mainNav } from "./nav.ts";
import { usePrototypeSignOut } from "./use-prototype-sign-out.ts";

export const VariantA = ({ name, children }: { name: string; children: ReactNode }) => {
  const { pathname } = useLocation();
  const signOut = usePrototypeSignOut();

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <span className="px-2 py-1 font-heading font-semibold tracking-tight group-data-[collapsible=icon]:hidden">Wishlist</span>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {mainNav.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton isActive={pathname === item.to} render={<Link search to={item.to} />} tooltip={item.label}>
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={pathname === accountNav.to} render={<Link search to={accountNav.to} />} size="lg" tooltip={name}>
                <Avatar size="sm"><AvatarFallback>{name.slice(0, 1)}</AvatarFallback></Avatar>
                <span className="truncate">{name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={signOut} tooltip="Sign out">
                <LogOutIcon />
                <span>Sign out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-b px-4">
          <SidebarTrigger />
        </header>
        <main className="mx-auto w-full max-w-3xl px-6 py-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
};
