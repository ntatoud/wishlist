import { BookmarkCheckIcon, GiftIcon, UserIcon, UsersIcon } from "lucide-react";

/**
 * The pages of the app's navigation. `exact`: whether only the page itself, not
 * the pages under it, marks the tab current; `/` is above every page.
 */
export const PAGE_TABS = [
  { exact: true, icon: GiftIcon, label: "My Wishlist", to: "/" },
  { exact: false, icon: UsersIcon, label: "Friends", to: "/friends" },
  { exact: false, icon: BookmarkCheckIcon, label: "Reserved", to: "/reserved" },
] as const;

/** A tab on a phone only: from `md`, the avatar menu leads to Account. */
export const ACCOUNT_TAB = {
  exact: false,
  icon: UserIcon,
  label: "Account",
  to: "/account",
} as const;
