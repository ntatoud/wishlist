import { useRouter } from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";

import { holds, USERS_PAGE } from "#/modules/admin/admin-pages.ts";

/**
 * Whether `user` holds the Permission of Admin → Users, the only Admin page,
 * where the Admin link leads. No single Permission opens the Admin area (ADR
 * 0003).
 */
export const useMayOpenAdmin = (user: typeof User.Type): boolean => {
  const { routesById } = useRouter();

  return holds(
    user,
    routesById[USERS_PAGE].options.staticData?.requiredPermission
  );
};
