import { createFileRoute, Outlet } from "@tanstack/react-router";

import { getCurrentUser } from "#/modules/auth/current-user.ts";
import { refuseSignedIn } from "#/modules/auth/guard.ts";
import { PublicLayout } from "#/modules/auth/public-layout.tsx";

/**
 * The pages a visitor reaches without a Session: Sign-up, then Sign-in. A
 * signed-in User is sent to `/`.
 */
export const Route = createFileRoute("/_public")({
  beforeLoad: async () => {
    refuseSignedIn(await getCurrentUser());
  },
  component: () => (
    <PublicLayout>
      <Outlet />
    </PublicLayout>
  ),
});
