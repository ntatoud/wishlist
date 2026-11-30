import { Link, useRouter } from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";

import { holds, USERS_PAGE } from "#/modules/admin/admin-pages.ts";

/**
 * Leads to Admin → Users, the only Admin page; absent when `user` lacks its
 * Permission. No single Permission opens the Admin area (ADR 0003).
 */
export const AdminLink = ({ user }: { readonly user: typeof User.Type }) => {
  const router = useRouter();
  const { staticData } = router.routesById[USERS_PAGE].options;

  if (!holds(user, staticData?.requiredPermission)) {
    return null;
  }

  return (
    <Link
      activeProps={{ className: "text-foreground" }}
      className="text-muted-foreground hover:text-foreground text-sm"
      to="/admin/users"
    >
      Admin
    </Link>
  );
};
