// PROTOTYPE
import { BookmarkCheckIcon, GiftIcon, UserIcon } from "lucide-react";

export const mainNav = [
  { icon: GiftIcon, label: "My Wishlist", to: "/" },
  { icon: BookmarkCheckIcon, label: "Reserved", to: "/reserved" },
] as const;

export const accountNav = { icon: UserIcon, label: "Account", to: "/account" } as const;
