import type { ReactElement } from "react";

import type { User } from "@wishlist/contracts/auth/current-user";
import type { Role } from "@wishlist/contracts/auth/permissions";

/**
 * Renders `children`, one element, only when `user` holds `role`. It hides UI
 * (ADR 0003): the server and the page's guard still enforce the Permission.
 */
export const WithRole = ({
  children,
  role,
  user,
}: {
  readonly children: ReactElement;
  readonly role: typeof Role.Type;
  readonly user: typeof User.Type;
}) => (user.role === role ? children : null);
