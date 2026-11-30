import { createFileRoute, Outlet } from "@tanstack/react-router";

import { useAdminPermission } from "#/modules/admin/use-admin-permission.ts";
import { AppLayout } from "#/modules/app/app-layout.tsx";
import { assertSignedIn } from "#/modules/auth/guard.ts";

const Layout = () => {
  const { currentUser } = Route.useRouteContext();
  const adminPermission = useAdminPermission();

  return (
    <AppLayout adminPermission={adminPermission} user={currentUser}>
      <Outlet />
    </AppLayout>
  );
};

/**
 * The pages only a signed-in User reaches. A visitor is sent to `/sign-in`
 * before any of them renders, on the server as in the browser.
 */
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: ({ context, location }) => {
    const { currentUser } = context;

    assertSignedIn(currentUser, location.href);

    return { currentUser };
  },
  component: Layout,
});
