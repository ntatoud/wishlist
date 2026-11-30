import { createFileRoute, Outlet } from "@tanstack/react-router";

import { PublicLayout } from "#/modules/auth/public-layout.tsx";

/** The pages a visitor reaches without a Session: Sign-up, then Sign-in. */
export const Route = createFileRoute("/_public")({
  component: () => (
    <PublicLayout>
      <Outlet />
    </PublicLayout>
  ),
});
