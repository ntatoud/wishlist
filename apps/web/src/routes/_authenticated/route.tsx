import { createFileRoute, Outlet } from "@tanstack/react-router";

import { AuthenticatedLayout } from "#/modules/auth/authenticated-layout.tsx";
import { getCurrentUser } from "#/modules/auth/current-user.ts";
import { assertSignedIn } from "#/modules/auth/guard.ts";

const Layout = () => {
  const { user } = Route.useRouteContext();

  return (
    <AuthenticatedLayout user={user}>
      <Outlet />
    </AuthenticatedLayout>
  );
};

/**
 * The pages only a signed-in User reaches. A visitor is sent to `/sign-in`
 * before any of them renders, on the server as in the browser.
 */
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ location }) => {
    const user = await getCurrentUser();

    assertSignedIn(user, location.href);

    return { user };
  },
  component: Layout,
});
