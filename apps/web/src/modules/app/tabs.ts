import { BookmarkCheckIcon, GiftIcon, UserIcon, UsersIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";

/**
 * The pages of the app's navigation. `exact`: whether only the page itself, not
 * the pages under it, marks the tab current; `/` is above every page. `label`
 * is a message, called at render time.
 */
export const PAGE_TABS = [
  { exact: true, icon: GiftIcon, label: m.app_tab_my_wishlists, to: "/" },
  { exact: false, icon: UsersIcon, label: m.app_tab_friends, to: "/friends" },
  {
    exact: false,
    icon: BookmarkCheckIcon,
    label: m.app_tab_reserved,
    to: "/reserved",
  },
] as const;

/** A tab on a phone only: from `md`, the avatar menu leads to Account. */
export const ACCOUNT_TAB = {
  exact: false,
  icon: UserIcon,
  label: m.app_tab_account,
  to: "/account",
} as const;
