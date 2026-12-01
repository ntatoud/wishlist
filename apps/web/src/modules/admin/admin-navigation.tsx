import { Link } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

const PAGES = [
  { label: m.admin_users_title, to: "/admin/users" },
  { label: m.admin_feature_flags_title, to: "/admin/feature-flags" },
] as const;

/**
 * The pages of the Admin area, as links. Not `@wishlist/ui/tabs`, a tablist
 * that switches panels in place: these navigate, as the app's own tabs do
 * (`app-layout.tsx`).
 */
export const AdminNavigation = () => (
  <nav aria-label={m.admin_navigation()} className="flex gap-1 border-b">
    {PAGES.map(({ label, to }) => (
      <Link
        className="text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground -mb-px border-b-2 border-transparent px-3 py-2 text-sm"
        key={to}
        to={to}
      >
        {label()}
      </Link>
    ))}
  </nav>
);
