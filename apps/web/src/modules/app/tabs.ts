import {
  RiBookmarkLine,
  RiGiftLine,
  RiGroupLine,
  RiNotification3Line,
  RiUserLine,
} from "@remixicon/react";

import { m } from "@zenvie/i18n/messages";

/**
 * The pages of the app's navigation. `under`: where the pages under a tab's
 * page live, which keep its tab current; one of my Wishlists is under My
 * Wishlists, though `/` is above every page. `label` is a message, called at
 * render time.
 */
export const PAGE_TABS = [
  {
    icon: RiGiftLine,
    label: m.app_tab_my_wishlists,
    to: "/",
    under: "/wishlists",
  },
  {
    icon: RiGroupLine,
    label: m.app_tab_friends,
    to: "/friends",
    under: "/friends",
  },
  {
    icon: RiBookmarkLine,
    label: m.app_tab_reserved,
    to: "/reserved",
    under: "/reserved",
  },
] as const;

/** A tab on a phone only: from `md`, the bell of the top bar leads to Notifications. */
export const NOTIFICATIONS_TAB = {
  icon: RiNotification3Line,
  label: m.app_tab_notifications,
  to: "/notifications",
  under: "/notifications",
} as const;

/** A tab on a phone only, which shows the User's mark: from `md`, the avatar menu leads to Account. */
export const ACCOUNT_TAB = {
  icon: RiUserLine,
  label: m.app_tab_account,
  to: "/account",
  under: "/account",
} as const;

type Tab =
  | (typeof PAGE_TABS)[number]
  | typeof NOTIFICATIONS_TAB
  | typeof ACCOUNT_TAB;

/** Whether `pathname` is the page of `tab`, or a page under it. */
export const isOnTab = (
  tab: Pick<Tab, "to" | "under">,
  pathname: string
): boolean => pathname === tab.to || pathname.startsWith(`${tab.under}/`);
