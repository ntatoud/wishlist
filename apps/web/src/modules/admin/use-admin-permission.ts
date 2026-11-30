import { useRouter } from "@tanstack/react-router";

import type { Permission } from "@wishlist/contracts/auth/permissions";

import { USERS_PAGE } from "#/modules/admin/admin-pages.ts";

/**
 * The Permission of Admin → Users, the only Admin page, where the Admin link
 * leads. No single Permission opens the Admin area (ADR 0003).
 */
export const useAdminPermission = (): typeof Permission.Type | undefined =>
  useRouter().routesById[USERS_PAGE].options.staticData?.requiredPermission;
