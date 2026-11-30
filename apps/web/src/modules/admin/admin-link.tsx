import { Link, useRouter } from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";

import { adminPageFor, routesOf } from "#/modules/admin/admin-pages.ts";

/**
 * Leads to the first Admin page `user` may open; absent when they may open
 * none. No single Permission opens the Admin area (ADR 0003).
 */
export const AdminLink = ({ user }: { readonly user: typeof User.Type }) => {
  const router = useRouter();
  const page = adminPageFor(user, routesOf(router.routesById));

  if (page === undefined) {
    return null;
  }

  return (
    <Link
      activeProps={{ className: "text-foreground" }}
      className="text-muted-foreground hover:text-foreground text-sm"
      to={page}
    >
      Admin
    </Link>
  );
};
